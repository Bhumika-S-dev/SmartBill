import axios from 'axios';

const getToken = () =>
  localStorage.getItem('smartbill_token') || sessionStorage.getItem('smartbill_token');

export const clearAuthStorage = () => {
  localStorage.removeItem('smartbill_token');
  localStorage.removeItem('smartbill_user');
  sessionStorage.removeItem('smartbill_token');
  sessionStorage.removeItem('smartbill_user');
};

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for unified data & error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const reqUrl = error.config?.url || '';
    const isAuthAttempt = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register');

    if (error.response?.status === 401 && !isAuthAttempt) {
      clearAuthStorage();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    const message = error.response?.data?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

// Service API bundles
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users'),
  createUser: (data) => api.post('/auth/users', data),
  toggleUserStatus: (id) => api.patch(`/auth/users/${id}/status`),
  createCashier: (data) => api.post('/auth/cashier', data),
  changePassword: (data) => api.post('/auth/change-password', data),
};

export const productService = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  getByCode: (code) => api.get(`/products/code/${code}`),
  getLowStock: () => api.get('/products/low-stock'),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

export const categoryService = {
  getAll: () => api.get('/categories'),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

export const customerService = {
  getAll: (params) => api.get('/customers', { params }),
  getById: (id) => api.get(`/customers/${id}`),
  getBills: (id) => api.get(`/customers/${id}/bills`),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  delete: (id) => api.delete(`/customers/${id}`),
};

export const billingService = {
  createBill: (data) => api.post('/bills', data),
  getAll: (params) => api.get('/bills', { params }),
  getById: (id) => api.get(`/bills/${id}`),
  getByInvoiceNumber: (invoiceNumber) => api.get(`/bills/invoice/${invoiceNumber}`),
  getPdfUrl: (invoiceNumber) => `/api/bills/invoice/${invoiceNumber}/pdf`,
  downloadPdf: async (invoiceNumber) => {
    const token = getToken();
    const response = await axios.get(`/api/bills/invoice/${invoiceNumber}/pdf`, {
      responseType: 'blob',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Invoice-${invoiceNumber}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  },
};

export const inventoryService = {
  getAll: () => api.get('/inventory'),
  getLowStock: () => api.get('/inventory/low-stock'),
  stockIn: (data) => api.post('/inventory/stock-in', data),
  getMovements: () => api.get('/inventory/movements'),
  getMovementsByProduct: (productId) => api.get(`/inventory/movements/product/${productId}`),
};

export const reportService = {
  getDashboard: () => api.get('/reports/dashboard'),
  getDailySales: (days = 7, startDate = null, endDate = null) =>
    api.get('/reports/daily', {
      params: {
        days,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      },
    }),
  getCategorySales: () => api.get('/reports/categories'),
  getPaymentMethods: () => api.get('/reports/payment-methods'),
  getTopProducts: (limit = 5) => api.get('/reports/top-products', { params: { limit } }),
  getGrossProfit: () => api.get('/reports/profit'),
};

export const settingsService = {
  getSettings: () => api.get('/settings'),
  getPublic: () => api.get('/settings/public'),
  update: (data) => api.put('/settings', data),
};

export default api;
