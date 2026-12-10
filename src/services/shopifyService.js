/**
 * shopifyService — Headless Shopify Storefront API client for kloth.
 *
 * Uses the public Storefront Access Token (safe for browser/frontend use)
 * to fetch live products (including Qikink-synced products) and create
 * real Shopify Checkout sessions so paid/confirmed orders sync to Qikink.
 */

export const SHOPIFY_CONFIG = {
  domain: '8d2bkw-92.myshopify.com',
  accountUrl: 'https://klothhh.myshopify.com/account',
  storefrontAccessToken: '29145cf693422a4f304639269cd044df',
  apiVersion: '2025-01',
};

const ENDPOINT = `https://${SHOPIFY_CONFIG.domain}/api/${SHOPIFY_CONFIG.apiVersion}/graphql.json`;

async function storefrontFetch(query, variables = {}) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': SHOPIFY_CONFIG.storefrontAccessToken,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    throw new Error(`Shopify request failed (${res.status})`);
  }
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message || 'Shopify GraphQL error');
  }
  return json.data;
}

function inferCategory(node) {
  const haystack = `${node.productType || ''} ${(node.tags || []).join(' ')} ${node.title || ''}`.toLowerCase();
  if (haystack.includes('tee') || haystack.includes('t-shirt') || haystack.includes('tshirt')) return 'T-Shirts';
  if (haystack.includes('women') || haystack.includes('dress') || haystack.includes('skirt')) return 'Women';
  return 'Men';
}

function normalizeProduct(node) {
  const images = (node.images?.edges || []).map((e) => e.node.url).filter(Boolean);
  const variants = (node.variants?.edges || []).map((e) => {
    const v = e.node;
    const opts = {};
    (v.selectedOptions || []).forEach((o) => {
      opts[o.name.toLowerCase()] = o.value;
    });
    return {
      id: v.id,
      title: v.title,
      availableForSale: v.availableForSale,
      price: Math.round(Number(v.price?.amount || 0)),
      color: opts.color || opts.colour || '',
      size: opts.size || (v.title !== 'Default Title' ? v.title : 'One Size'),
      image: v.image?.url || '',
    };
  });

  const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
  const colors = [...new Set(variants.map((v) => v.color).filter(Boolean))];
  const firstAvailable = variants.find((v) => v.availableForSale) || variants[0];

  return {
    id: `sp_${node.handle}`,
    shopifyId: node.id,
    handle: node.handle,
    source: 'shopify',
    name: node.title,
    category: inferCategory(node),
    price: firstAvailable?.price || 0,
    sizes: sizes.length ? sizes : ['S', 'M', 'L', 'XL'],
    colors,
    variants,
    description: node.description || 'Crafted by kloth.',
    image: images[0] || firstAvailable?.image || '/products/p1.jpg',
    images: images.length ? images : [firstAvailable?.image || '/products/p1.jpg'],
    featured: true,
  };
}

let cachedProducts = null;
let cacheTime = 0;
const CACHE_TTL_MS = 60_000;

export async function fetchShopifyProducts(force = false) {
  if (!force && cachedProducts && Date.now() - cacheTime < CACHE_TTL_MS) {
    return cachedProducts;
  }
  const query = `
    query GetProducts {
      products(first: 50) {
        edges {
          node {
            id
            handle
            title
            description
            productType
            tags
            images(first: 10) {
              edges {
                node {
                  url
                  altText
                }
              }
            }
            variants(first: 100) {
              edges {
                node {
                  id
                  title
                  availableForSale
                  price {
                    amount
                    currencyCode
                  }
                  image {
                    url
                  }
                  selectedOptions {
                    name
                    value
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
    const data = await storefrontFetch(query);
    const list = (data?.products?.edges || []).map((e) => normalizeProduct(e.node));
    cachedProducts = list;
    cacheTime = Date.now();
    return list;
  } catch (err) {
    console.warn('Could not load Shopify products, falling back to local catalog:', err.message);
    return cachedProducts || [];
  }
}

/**
 * Create a live Shopify Cart / Checkout URL from kloth cart items.
 * Redirecting to the returned checkoutUrl sends the buyer to Shopify Checkout,
 * where confirmed/paid orders automatically sync to Qikink.
 */
export async function createShopifyCheckout(items, couponCode = '', buyerEmail = '') {
  const lines = items
    .filter((i) => i.variantId)
    .map((i) => ({
      merchandiseId: i.variantId,
      quantity: i.quantity,
    }));

  if (!lines.length) {
    throw new Error('No Shopify products in cart.');
  }

  const mutation = `
    mutation CartCreate($input: CartInput!) {
      cartCreate(input: $input) {
        cart {
          id
          checkoutUrl
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const input = { lines };
  if (couponCode?.trim()) {
    input.discountCodes = [couponCode.trim().toUpperCase()];
  }
  if (buyerEmail?.trim()) {
    input.buyerIdentity = { email: buyerEmail.trim().toLowerCase() };
  }

  const data = await storefrontFetch(mutation, { input });
  const userErrors = data?.cartCreate?.userErrors || [];
  if (userErrors.length) {
    throw new Error(userErrors[0].message || 'Could not start Shopify checkout.');
  }
  const checkoutUrl = data?.cartCreate?.cart?.checkoutUrl;
  if (!checkoutUrl) {
    throw new Error('Shopify did not return a checkout URL.');
  }
  return checkoutUrl;
}
