function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 254;
}

function sanitizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateRegisterInput(body) {
  const errors = [];
  const name = sanitizeString(body?.name);
  const email = sanitizeString(body?.email).toLowerCase();
  const password = typeof body?.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 80) {
    errors.push('Full name must be between 2 and 80 characters.');
  }
  if (!isValidEmail(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (password.length < 6 || password.length > 128) {
    errors.push('Password must be between 6 and 128 characters.');
  }

  return { valid: errors.length === 0, errors, data: { name, email, password } };
}

function validateLoginInput(body) {
  const errors = [];
  const email = sanitizeString(body?.email).toLowerCase();
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!isValidEmail(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (!password) {
    errors.push('Password is required.');
  }

  return { valid: errors.length === 0, errors, data: { email, password } };
}

function validateOrderInput(body) {
  const errors = [];
  const customerName = sanitizeString(body?.customerName);
  const customerEmail = sanitizeString(body?.customerEmail).toLowerCase();
  const phone = sanitizeString(body?.phone);
  const shippingAddress = sanitizeString(body?.shippingAddress);
  const city = sanitizeString(body?.city);
  const postalCode = sanitizeString(body?.postalCode);
  const country = sanitizeString(body?.country) || 'United States';
  const notes = sanitizeString(body?.notes).slice(0, 500);
  const paymentMethod = sanitizeString(body?.paymentMethod) || 'Cash on Delivery';
  const items = Array.isArray(body?.items) ? body.items : [];

  if (customerName.length < 2 || customerName.length > 100) {
    errors.push('Customer name must be between 2 and 100 characters.');
  }
  if (!isValidEmail(customerEmail)) {
    errors.push('Please provide a valid contact email.');
  }
  if (!/^[+\d\s().-]{7,20}$/.test(phone)) {
    errors.push('Please enter a valid phone number.');
  }
  if (shippingAddress.length < 5 || shippingAddress.length > 250) {
    errors.push('Shipping address must be between 5 and 250 characters.');
  }
  if (city.length < 2 || city.length > 100) {
    errors.push('City must be between 2 and 100 characters.');
  }
  if (postalCode.length < 3 || postalCode.length > 20) {
    errors.push('Please enter a valid postal/ZIP code.');
  }
  if (paymentMethod !== 'Cash on Delivery') {
    errors.push('Only Cash on Delivery is supported at this time.');
  }
  if (items.length === 0) {
    errors.push('Your cart is empty. Add at least one product before placing an order.');
  }

  const normalizedItems = [];
  for (const item of items) {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || productId <= 0) {
      errors.push('Invalid product ID in order items.');
      break;
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 99) {
      errors.push('Each item quantity must be a whole number between 1 and 99.');
      break;
    }
    normalizedItems.push({ productId, quantity });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      customerName,
      customerEmail,
      phone,
      shippingAddress,
      city,
      postalCode,
      country,
      paymentMethod,
      notes,
      items: normalizedItems
    }
  };
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validateOrderInput
};
