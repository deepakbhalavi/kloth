/**
 * Vercel Serverless Function: POST /api/cancel-order
 *
 * Verifies the buyer's Order ID + checkout email against Shopify Admin API,
 * checks that the order is not yet fulfilled/printed and within the cancel window,
 * then cancels it in Shopify (with automatic refund if prepaid & customer email).
 *
 * Required Vercel Environment Variables (either Option A or Option B):
 *   Option A (Shopify Dev Dashboard - dev.shopify.com):
 *     SHOPIFY_CLIENT_ID     — App Client ID
 *     SHOPIFY_CLIENT_SECRET — App Client Secret
 *   Option B (Legacy Custom App):
 *     SHOPIFY_ADMIN_TOKEN   — shpat_... Admin API Access Token
 *
 * Optional Environment Variables:
 *   SHOPIFY_STORE_DOMAIN — defaults to 'klothhh.myshopify.com'
 *   CANCEL_WINDOW_HOURS  — defaults to 4 (hours after order placement)
 */

const API_VERSION = '2025-01';

async function getAdminToken(domain) {
  if (process.env.SHOPIFY_ADMIN_TOKEN) {
    return { token: process.env.SHOPIFY_ADMIN_TOKEN, scope: 'admin_token' };
  }

  const clientId = process.env.SHOPIFY_CLIENT_ID;
  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return '';

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch(`https://${domain}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Shopify token exchange failed (${res.status}): ${text.slice(0, 160)}`);
  }

  const data = await res.json();
  if (!data.access_token) {
    throw new Error('Shopify did not return an access_token.');
  }

  return { token: data.access_token, scope: data.scope || '' };
}

async function shopifyAdmin(domain, token, query, variables = {}) {
  const res = await fetch(`https://${domain}/admin/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': token,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Shopify Admin API error (${res.status}): ${text.slice(0, 160)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message || 'Shopify Admin GraphQL error');
  }
  return json.data;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const domain = process.env.SHOPIFY_STORE_DOMAIN || 'klothhh.myshopify.com';
  const cancelWindowHours = Number(process.env.CANCEL_WINDOW_HOURS || 4);

  let token = '';
  let grantedScope = '';
  try {
    const auth = await getAdminToken(domain);
    token = auth?.token || '';
    grantedScope = auth?.scope || '';
  } catch (err) {
    console.error('cancel-order auth error:', err);
    return res.status(500).json({
      error: 'Could not authenticate with Shopify. Please use WhatsApp support below.',
    });
  }

  if (!token) {
    return res.status(503).json({
      error: 'Instant cancellation is not configured yet. Please use WhatsApp or Email below to cancel.',
    });
  }

  const { orderNumber, email, reason } = req.body || {};
  const cleanOrder = String(orderNumber || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanOrder || !cleanEmail) {
    return res.status(400).json({ error: 'Please enter both your Order ID and checkout email.' });
  }

  // Normalize "#1001" / "1001" for Shopify search
  const normalizedNum = cleanOrder.startsWith('#') ? cleanOrder : `#${cleanOrder}`;
  const rawToken = cleanOrder.replace(/^#/, '');

  try {
    const findQuery = `
      query FindOrder($q: String!) {
        orders(first: 5, query: $q) {
          edges {
            node {
              id
              name
              confirmationNumber
              email
              createdAt
              cancelledAt
              displayFulfillmentStatus
              displayFinancialStatus
              customer {
                email
              }
            }
          }
        }
      }
    `;

    // Search by order name first (e.g. #1001), fallback to confirmation number (e.g. GNX39GPKH)
    let data = await shopifyAdmin(domain, token, findQuery, { q: `name:${normalizedNum}` });
    let edges = data?.orders?.edges || [];

    if (!edges.length) {
      data = await shopifyAdmin(domain, token, findQuery, { q: `confirmation_number:${rawToken}` });
      edges = data?.orders?.edges || [];
    }

    const order = edges
      .map((e) => e.node)
      .find((o) => {
        const orderEmails = [o.email, o.customer?.email].filter(Boolean).map((e) => e.toLowerCase());
        const matchesId =
          o.name?.toLowerCase() === normalizedNum.toLowerCase() ||
          o.confirmationNumber?.toLowerCase() === rawToken.toLowerCase();
        return matchesId && orderEmails.includes(cleanEmail);
      });

    if (!order) {
      return res.status(404).json({
        error: 'We could not find a matching order for that Order ID and email. Please double-check your confirmation email.',
      });
    }

    if (order.cancelledAt) {
      return res.status(409).json({
        error: `Order ${order.name} is already cancelled.`,
      });
    }

    const blockedStatuses = ['FULFILLED', 'PARTIALLY_FULFILLED', 'IN_PROGRESS', 'ON_HOLD'];
    if (blockedStatuses.includes(order.displayFulfillmentStatus)) {
      return res.status(409).json({
        error: `Order ${order.name} has already started printing or shipping and cannot be cancelled automatically. Please message us on WhatsApp.`,
      });
    }

    const ageHours = (Date.now() - new Date(order.createdAt).getTime()) / (1000 * 60 * 60);
    if (Number.isFinite(cancelWindowHours) && cancelWindowHours > 0 && ageHours > cancelWindowHours) {
      return res.status(409).json({
        error: `Online cancellation is only available within ${cancelWindowHours} hours of ordering (before printing starts). Please contact us on WhatsApp.`,
      });
    }

    const cancelMutation = `
      mutation CancelOrder(
        $orderId: ID!
        $reason: OrderCancelReason!
        $notifyCustomer: Boolean!
        $restock: Boolean!
        $refund: Boolean!
        $staffNote: String
      ) {
        orderCancel(
          orderId: $orderId
          reason: $reason
          notifyCustomer: $notifyCustomer
          restock: $restock
          refund: $refund
          staffNote: $staffNote
        ) {
          job {
            id
            done
          }
          orderCancelUserErrors {
            field
            message
            code
          }
        }
      }
    `;

    const cancelData = await shopifyAdmin(domain, token, cancelMutation, {
      orderId: order.id,
      reason: 'CUSTOMER',
      notifyCustomer: true,
      restock: true,
      refund: true,
      staffNote: reason ? `Cancelled by customer via kloth website: ${String(reason).slice(0, 200)}` : 'Cancelled by customer via kloth website',
    });

    const userErrors = cancelData?.orderCancel?.orderCancelUserErrors || [];
    if (userErrors.length) {
      return res.status(400).json({
        error: userErrors[0].message || 'Shopify could not cancel this order.',
      });
    }

    return res.status(200).json({
      ok: true,
      orderName: order.name,
      message: `Order ${order.name} has been cancelled. You will receive a confirmation email shortly (prepaid refunds return to your original payment method in 5–7 business days).`,
    });
  } catch (err) {
    console.error('cancel-order error:', err);
    const scopeHint =
      err?.message?.toLowerCase().includes('access denied') && grantedScope !== 'admin_token'
        ? ` (Granted scopes on token: ${grantedScope || 'none'})`
        : '';
    return res.status(500).json({
      error: err?.message
        ? `Could not cancel order: ${err.message}${scopeHint}`
        : 'Something went wrong while cancelling your order. Please try WhatsApp support below.',
    });
  }
}
