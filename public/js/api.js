const API_BASE = '/api';
const TOKEN_KEY = 'codealpha_auth_token';

function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiRequest(endpoint, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  };

  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : { error: await response.text() };

  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.details = data.details || null;
    throw err;
  }

  return data;
}

window.StoreAPI = {
  getAuthToken,
  setAuthToken,
  getProducts(params = {}) {
    const qs = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        qs.set(key, String(val).trim());
      }
    }
    const query = qs.toString();
    return apiRequest(`/products${query ? `?${query}` : ''}`);
  },
  getProduct(idOrSlug) {
    return apiRequest(`/products/${encodeURIComponent(idOrSlug)}`);
  },
  register(payload) {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  login(payload) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  getMe() {
    return apiRequest('/auth/me');
  },
  placeOrder(payload) {
    return apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  getMyOrders() {
    return apiRequest('/orders/my-orders');
  },
  getOrderById(id) {
    return apiRequest(`/orders/${encodeURIComponent(id)}`);
  }
};
