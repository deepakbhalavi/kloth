// Simple, reusable form validation helpers.

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep',
];

export function validateAddress(v) {
  const e = {};
  if (!v.fullName.trim()) e.fullName = 'Please enter your full name.';
  else if (v.fullName.trim().length < 2) e.fullName = 'Name must be at least 2 characters.';

  if (!v.phone.trim()) e.phone = 'Please enter your mobile number.';
  else if (!/^[6-9]\d{9}$/.test(v.phone.replace(/\s+/g, '')))
    e.phone = 'Enter a valid 10-digit mobile number (starting with 6–9).';

  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    e.email = 'Enter a valid email address.';

  if (!v.address1.trim()) e.address1 = 'Please enter your house / street address.';
  else if (v.address1.trim().length < 5) e.address1 = 'Address looks too short.';

  if (!v.city.trim()) e.city = 'Please enter your city.';
  if (!v.state) e.state = 'Please select your state.';

  if (!v.pincode.trim()) e.pincode = 'Please enter your PIN code.';
  else if (!/^[1-9]\d{5}$/.test(v.pincode.trim())) e.pincode = 'Enter a valid 6-digit PIN code.';

  return e;
}

export function validateListing(v) {
  const e = {};
  const name = v.name.trim();
  if (!name) e.name = 'Please enter a product name.';
  else if (name.length < 3) e.name = 'Product name must be at least 3 characters.';
  else if (name.length > 60) e.name = 'Product name must be 60 characters or fewer.';

  if (!v.category) e.category = 'Please choose a category.';

  const price = Number(v.price);
  if (v.price === '' || v.price === null) e.price = 'Please enter a price.';
  else if (!Number.isFinite(price) || price <= 0) e.price = 'Price must be a number greater than 0.';
  else if (!Number.isInteger(price)) e.price = 'Please enter a whole rupee amount.';
  else if (price > 100000) e.price = 'Price must be ₹1,00,000 or less.';

  if (!v.sizes.length) e.sizes = 'Select at least one size.';

  const desc = v.description.trim();
  if (!desc) e.description = 'Please add a short description.';
  else if (desc.length < 10) e.description = 'Description must be at least 10 characters.';
  else if (desc.length > 500) e.description = 'Description must be 500 characters or fewer.';

  if (!v.image) e.image = 'Please upload a product image.';
  return e;
}

export function validateSignIn(v) {
  const e = {};
  if (!v.email.trim()) e.email = 'Please enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    e.email = 'Enter a valid email address.';

  if (!v.password) e.password = 'Please enter your password.';
  else if (v.password.length < 6) e.password = 'Password must be at least 6 characters.';
  return e;
}

export function validateSignUp(v) {
  const e = {};
  if (!v.fullName.trim()) e.fullName = 'Please enter your full name.';
  else if (v.fullName.trim().length < 2) e.fullName = 'Name must be at least 2 characters.';

  if (!v.email.trim()) e.email = 'Please enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    e.email = 'Enter a valid email address.';

  if (!v.password) e.password = 'Please create a password.';
  else if (v.password.length < 6) e.password = 'Password must be at least 6 characters.';

  if (!v.confirmPassword) e.confirmPassword = 'Please confirm your password.';
  else if (v.confirmPassword !== v.password) e.confirmPassword = 'Passwords do not match.';
  return e;
}
