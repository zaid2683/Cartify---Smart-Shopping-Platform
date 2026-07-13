import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh/`, { refresh });
          localStorage.setItem('access_token', data.access);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

export const authAPI = {
  register: (data) => api.post('/auth/register/', data),
  login: (data) => api.post('/auth/login/', data),
  profile: () => api.get('/auth/profile/'),
  updateProfile: (data) => api.patch('/auth/profile/', data),
  forgotPassword: (email) => api.post('/auth/forgot-password/', { email }),
  resetPassword: (data) => api.post('/auth/reset-password/', data),
  addresses: () => api.get('/auth/addresses/'),
  createAddress: (data) => api.post('/auth/addresses/', data),
  updateAddress: (id, data) => api.patch(`/auth/addresses/${id}/`, data),
  deleteAddress: (id) => api.delete(`/auth/addresses/${id}/`),
};

export const productAPI = {
  list: (params) => api.get('/products/', { params }),
  get: (slug) => api.get(`/products/${slug}/`),
  categories: () => api.get('/products/categories/'),
  wishlist: () => api.get('/products/wishlist/'),
  addWishlist: (productId) => api.post('/products/wishlist/', { product_id: productId }),
  removeWishlist: (productId) => api.delete(`/products/wishlist/${productId}/`),
  validateCoupon: (code, subtotal) => api.post('/products/coupons/validate/', { code, subtotal }),
  create: (data) => api.post('/products/', data),
  update: (slug, data) => api.patch(`/products/${slug}/`, data),
  delete: (slug) => api.delete(`/products/${slug}/`),
  uploadImage: (slug, file, { is_primary = false, alt_text = '' } = {}) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('is_primary', is_primary);
    if (alt_text) formData.append('alt_text', alt_text);
    return api.post(`/products/${slug}/images/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const cartAPI = {
  get: () => api.get('/cart/'),
  add: (productId, quantity = 1) => api.post('/cart/add/', { product_id: productId, quantity }),
  update: (id, quantity) => api.patch(`/cart/items/${id}/`, { quantity }),
  remove: (id) => api.delete(`/cart/items/${id}/remove/`),
};

export const orderAPI = {
  list: () => api.get('/orders/'),
  get: (orderNumber) => api.get(`/orders/${orderNumber}/`),
  checkout: (data) => api.post('/orders/checkout/', data),
  updateStatus: (orderNumber, status) => api.patch(`/orders/${orderNumber}/status/`, { status }),
  invoice: (orderNumber) => api.get(`/orders/${orderNumber}/invoice/`, { responseType: 'blob' }),
};

export const paymentAPI = {
  config: () => api.get('/payments/config/'),
  razorpayCreate: (orderNumber) => api.post('/payments/razorpay/create-order/', { order_number: orderNumber }),
  razorpayVerify: (data) => api.post('/payments/razorpay/verify/', data),
  stripeCreate: (orderNumber) => api.post('/payments/stripe/create-intent/', { order_number: orderNumber }),
  stripeConfirm: (data) => api.post('/payments/stripe/confirm/', data),
  list: () => api.get('/payments/'),
};

export const reviewAPI = {
  list: (productId) => api.get(`/reviews/product/${productId}/`),
  create: (productId, data) => api.post(`/reviews/product/${productId}/`, data),
  insights: (productId) => api.get(`/reviews/product/${productId}/insights/`),
};

export const aiAPI = {
  recommendations: () => api.get('/ai/recommendations/'),
  search: (q) => api.get('/ai/search/', { params: { q } }),
  similar: (productId) => api.get(`/ai/similar/${productId}/`),
  boughtTogether: (productId) => api.get(`/ai/bought-together/${productId}/`),
  chatbot: (message) => api.post('/ai/chatbot/', { message }),
  salesPrediction: () => api.get('/ai/sales-prediction/'),
  insights: () => api.get('/ai/insights/'),
};

export const analyticsAPI = {
  dashboard: (days = 30) => api.get('/analytics/dashboard/', { params: { days } }),
  reports: () => api.get('/analytics/reports/'),
};

export const notificationAPI = {
  list: () => api.get('/notifications/'),
  markRead: (id) => api.patch(`/notifications/${id}/read/`),
  markAllRead: () => api.post('/notifications/mark-all-read/'),
};

export const adminAPI = {
  users: (params) => api.get('/auth/admin/users/', { params }),
  updateUser: (id, data) => api.patch(`/auth/admin/users/${id}/`, data),
  approveSeller: (id) => api.post(`/auth/admin/approve-seller/${id}/`),
};

export default api;
