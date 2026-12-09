/**
 * storeService — the single data-access layer for kloth.
 *
 * Every read/write of products, listings, cart and orders goes through here.
 * Today it uses a local JSON file + localStorage. To add a backend later,
 * replace the bodies of these functions with fetch() calls; the rest of the
 * app does not need to change. Functions are async for that reason.
 */
import seedCampaigns from '../data/campaigns.json';
import { SHOPIFY_CONFIG, createShopifyCheckout, fetchShopifyProducts } from './shopifyService';

export { SHOPIFY_CONFIG, createShopifyCheckout };

const KEYS = {
  cart: 'kloth_cart',
  listings: 'kloth_listings',
  users: 'kloth_users',
  currentUser: 'kloth_current_user',
  admin: 'kloth_admin',
  coupon: 'kloth_coupon',
  wishlist: 'kloth_wishlist',
  recentOrders: 'kloth_recent_orders',
};

export const CATEGORIES = ['Men', 'Women', 'T-Shirts'];
export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/* ---------- localStorage helpers ---------- */
function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    if (err && err.name === 'QuotaExceededError') {
      throw new Error('Storage is full. Please delete some listings and try again.');
    }
    throw err;
  }
}

/* ---------- Products (Live Shopify + Admin listings only) ---------- */
export async function getProducts() {
  const shopify = await fetchShopifyProducts();
  return [...shopify, ...read(KEYS.listings, [])];
}

export async function getProductById(id) {
  const all = await getProducts();
  return all.find((p) => p.id === id) || null;
}

export async function getFeaturedProducts() {
  const shopify = await fetchShopifyProducts();
  return [...shopify, ...read(KEYS.listings, [])].slice(0, 6);
}

export async function getCampaigns() {
  return seedCampaigns;
}

/* ---------- User listings (Sell) ---------- */
export async function getListings() {
  return read(KEYS.listings, []);
}

export async function addListing(data) {
  const listing = {
    ...data,
    id: `u${Date.now()}`,
    userListed: true,
    createdAt: new Date().toISOString(),
  };
  write(KEYS.listings, [listing, ...read(KEYS.listings, [])]);
  return listing;
}

export async function deleteListing(id) {
  write(KEYS.listings, read(KEYS.listings, []).filter((p) => p.id !== id));
  // Remove the deleted product from the cart too.
  write(KEYS.cart, read(KEYS.cart, []).filter((i) => i.productId !== id));
}

/* ---------- Cart & Coupon ---------- */
export function getCart() {
  return read(KEYS.cart, []);
}

export function saveCart(items) {
  write(KEYS.cart, items);
}

export function getSavedCoupon() {
  return read(KEYS.coupon, '');
}

export function saveCoupon(code) {
  if (!code) localStorage.removeItem(KEYS.coupon);
  else write(KEYS.coupon, code);
}

/* ---------- Wishlist ---------- */
export function getWishlist() {
  return read(KEYS.wishlist, []);
}

export function toggleWishlistItem(productId) {
  const list = read(KEYS.wishlist, []);
  const exists = list.includes(productId);
  const next = exists ? list.filter((id) => id !== productId) : [productId, ...list];
  write(KEYS.wishlist, next);
  return { saved: !exists, wishlist: next };
}

/* ---------- Orders & Recent Checkouts ---------- */
export function getRecentOrders() {
  return read(KEYS.recentOrders, []);
}

export function recordCheckoutOrder({ items, total, checkoutUrl = '', source = 'shopify' }) {
  const entry = {
    id: `KL${Date.now().toString().slice(-6)}`,
    source,
    items: items.map((i) => ({
      productId: i.productId || i.id || '',
      name: i.name,
      size: i.size,
      color: i.color || '',
      price: i.price,
      quantity: i.quantity,
      image: i.image,
    })),
    total,
    checkoutUrl,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...read(KEYS.recentOrders, [])].slice(0, 20);
  write(KEYS.recentOrders, next);
  return entry;
}

export async function placeOrder({ address, items, total }) {
  // Demo: no payment and nothing is sent anywhere.
  const order = {
    orderId: `KL${Date.now().toString().slice(-8)}`,
    address,
    items,
    total,
    placedAt: new Date().toISOString(),
  };
  recordCheckoutOrder({ items, total, source: 'demo' });
  return order;
}

/* ---------- Demo Auth (frontend-only, localStorage) ---------- */
export function getCurrentUser() {
  return read(KEYS.currentUser, null);
}

export async function signUpDemo({ fullName, email, password }) {
  const normalized = email.trim().toLowerCase();
  const users = read(KEYS.users, []);
  if (users.some((u) => u.email === normalized)) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }
  const newUser = {
    id: `usr_${Date.now()}`,
    fullName: fullName.trim(),
    email: normalized,
    // Demo-only local storage; never store plaintext passwords in a real backend.
    password,
    createdAt: new Date().toISOString(),
  };
  write(KEYS.users, [newUser, ...users]);
  const session = { id: newUser.id, fullName: newUser.fullName, email: newUser.email };
  write(KEYS.currentUser, session);
  return session;
}

export async function signInDemo({ email, password }) {
  const normalized = email.trim().toLowerCase();
  const users = read(KEYS.users, []);
  const found = users.find((u) => u.email === normalized);
  if (!found || found.password !== password) {
    throw new Error('Invalid email or password. Need an account? Switch to Sign Up.');
  }
  const session = { id: found.id, fullName: found.fullName, email: found.email };
  write(KEYS.currentUser, session);
  return session;
}

export async function signOutDemo() {
  localStorage.removeItem(KEYS.currentUser);
}

/* ---------- Demo Admin Gate (frontend-only, replace with real backend auth later) ---------- */
export const DEMO_ADMIN = {
  email: 'kloth@gmail.com',
  passcode: 'kloth123',
};

export function isAdminSignedIn() {
  return read(KEYS.admin, false) === true;
}

export async function signInAdmin({ email, password }) {
  if (
    email.trim().toLowerCase() !== DEMO_ADMIN.email ||
    password !== DEMO_ADMIN.passcode
  ) {
    throw new Error('Invalid admin credentials.');
  }
  write(KEYS.admin, true);
  return true;
}

export async function signOutAdmin() {
  localStorage.removeItem(KEYS.admin);
}
