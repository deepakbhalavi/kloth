/**
 * Vercel Serverless Function: POST /api/orders
 *
 * Fetches real Shopify orders for a customer's checkout email so they can
 * view their order list, shipment tracking links, and cancel eligible orders
 * with one click (without manually typing Order IDs).
 *
 * Uses the same SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET (or SHOPIFY_ADMIN_TOKEN)
 * already configured in Vercel. Requires only read_orders / write_orders scope.
 */

const API_VERSION = '2025-01';

async function getAdminToken(domain) {
  if (process.env.SHOPIFY_ADMIN_TOKEN) {
    return process.env.SHOPIFY_ADMIN_TOKEN;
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
    throw new Error(`Shopify auth failed (${res.status}): ${text.slice(0, 140)}`);
  }

  const data = await res.json();
  if (!data.access_token) throw new Error('Shopify did not return an access_token.');
  return data.access_token;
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
    throw new Error(json.errors[0].message || 'Shopify GraphQL error');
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
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  let token = '';
  try {
    token = await getAdminToken(domain);
  } catch (err) {
    console.error('orders auth error:', err);
    return res.status(500).json({ error: 'Could not connect to Shopify right now.' });
  }

  if (!token) {
    return res.status(503).json({ error: 'Order lookup is not configured yet.' });
  }

  const query = `
    query CustomerOrders($q: String!) {
      orders(first: 20, sortKey: CREATED_AT, reverse: true, query: $q) {
        edges {
          node {
            id
            name
            email
            createdAt
            cancelledAt
            displayFulfillmentStatus
            displayFinancialStatus
            totalPriceSet {
              shopMoney {
                amount
                currencyCode
              }
            }
            shippingAddress {
              city
              province
              country
            }
            fulfillments(first: 5) {
              trackingInfo {
                number
                url
                company
              }
            }
            lineItems(first: 20) {
              edges {
                node {
                  title
                  variantTitle
                  quantity
                  originalUnitPriceSet {
                    shopMoney {
                      amount
                    }
                  }
                  image {
                    url
                  }
                  product {
                    handle
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  try {
    const data = await shopifyAdmin(domain, token, query, { q: `email:"${cleanEmail}"` });
    const blockedStatuses = ['FULFILLED', 'PARTIALLY_FULFILLED', 'IN_PROGRESS', 'ON_HOLD'];

    const orders = (data?.orders?.edges || [])
      .map((e) => e.node)
      .filter((o) => (o.email || '').trim().toLowerCase() === cleanEmail)
      .map((o) => {
        const trackingList = (o.fulfillments || []).flatMap((f) => f.trackingInfo || []);
        const tracking = trackingList[0] || null;
        const ageHours = (Date.now() - new Date(o.createdAt).getTime()) / (1000 * 60 * 60);
        const withinWindow = !Number.isFinite(cancelWindowHours) || cancelWindowHours <= 0 || ageHours <= cancelWindowHours;
        const canCancel =
          !o.cancelledAt &&
          !blockedStatuses.includes(o.displayFulfillmentStatus) &&
          withinWindow;

        const addr = o.shippingAddress;
        const shipTo = addr
          ? [addr.city, addr.province, addr.country].filter(Boolean).join(', ')
          : 'India';

        return {
          id: o.id,
          name: o.name,
          email: o.email,
          createdAt: o.createdAt,
          cancelledAt: o.cancelledAt,
          fulfillmentStatus: o.displayFulfillmentStatus,
          financialStatus: o.displayFinancialStatus,
          total: Math.round(Number(o.totalPriceSet?.shopMoney?.amount || 0)),
          shipTo,
          canCancel,
          cancelBlockedReason: o.cancelledAt
            ? 'Cancelled'
            : blockedStatuses.includes(o.displayFulfillmentStatus)
              ? 'Already in printing / shipped'
              : !withinWindow
                ? `Cancel window (${cancelWindowHours}h) expired`
                : '',
          tracking: tracking
            ? {
                number: tracking.number || '',
                url: tracking.url || '',
                company: tracking.company || '',
              }
            : null,
          items: (o.lineItems?.edges || []).map((li) => ({
            title: li.node.title,
            variantTitle: li.node.variantTitle || '',
            quantity: li.node.quantity,
            price: Math.round(Number(li.node.originalUnitPriceSet?.shopMoney?.amount || 0)),
            image: li.node.image?.url || '',
            productId: li.node.product?.handle ? `sp_${li.node.product.handle}` : '',
          })),
        };
      });

    return res.status(200).json({ orders });
  } catch (err) {
    console.error('orders fetch error:', err);
    return res.status(500).json({ error: err?.message || 'Could not load your orders.' });
  }
}
