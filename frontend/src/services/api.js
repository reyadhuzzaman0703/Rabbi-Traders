const API_BASE = import.meta.env.VITE_API_URL || "/api";

const getToken = () => localStorage.getItem("rt_token");

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || "Request failed");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

const buildQuery = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, value);
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
};

export const authAPI = {
  register: (payload) => request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  getMe: () => request("/auth/me"),
};

export const userAPI = {
  getProfile: () => request("/users/me"),
  updateProfile: (payload) => request("/users/me", { method: "PUT", body: JSON.stringify(payload) }),
  changePassword: (payload) => request("/users/change-password", { method: "PUT", body: JSON.stringify(payload) }),
  getAllUsers: (params) => request(`/users${buildQuery(params)}`),
  updateUserStatus: (userId, isActive) =>
    request(`/users/${userId}/status`, { method: "PATCH", body: JSON.stringify({ isActive }) }),
  updateUserRole: (userId, role) =>
    request(`/users/${userId}/role`, { method: "PATCH", body: JSON.stringify({ role }) }),
};

export const categoryAPI = {
  getAll: (params) => request(`/categories${buildQuery(params)}`),
  getSubcategories: (categoryId) => request(`/categories/${categoryId}/subcategories`),
  create: (payload) => request("/categories", { method: "POST", body: JSON.stringify(payload) }),
  update: (categoryId, payload) => request(`/categories/${categoryId}`, { method: "PUT", body: JSON.stringify(payload) }),
  toggleStatus: (categoryId, isActive) =>
    request(`/categories/${categoryId}/status`, { method: "PATCH", body: JSON.stringify({ isActive }) }),
};

export const productAPI = {
  getAll: (params) => request(`/products${buildQuery(params)}`),
  getByIdOrSlug: (idOrSlug) => request(`/products/${idOrSlug}`),
  getBrands: () => request("/products/brands"),
  create: (payload) => request("/products", { method: "POST", body: JSON.stringify(payload) }),
  update: (productId, payload) => request(`/products/${productId}`, { method: "PUT", body: JSON.stringify(payload) }),
  toggleStatus: (productId, isActive) =>
    request(`/products/${productId}/status`, { method: "PATCH", body: JSON.stringify({ isActive }) }),
  remove: (productId) => request(`/products/${productId}`, { method: "DELETE" }),
};

export const cartAPI = {
  get: () => request("/cart"),
  add: (productId, quantity = 1) =>
    request("/cart/add", { method: "POST", body: JSON.stringify({ productId, quantity }) }),
  updateItem: (productId, quantity) =>
    request(`/cart/item/${productId}`, { method: "PUT", body: JSON.stringify({ quantity }) }),
  removeItem: (productId) => request(`/cart/item/${productId}`, { method: "DELETE" }),
  clear: () => request("/cart/clear", { method: "DELETE" }),
};

export const orderAPI = {
  create: (payload) => request("/orders", { method: "POST", body: JSON.stringify(payload) }),
  getMyOrders: (params) => request(`/orders/my-orders${buildQuery(params)}`),
  getById: (orderId) => request(`/orders/${orderId}`),
  getInvoice: (orderId) => request(`/orders/${orderId}/invoice`),
  cancel: (orderId, reason) =>
    request(`/orders/${orderId}/cancel`, { method: "PATCH", body: JSON.stringify({ reason }) }),
  getAll: (params) => request(`/orders${buildQuery(params)}`),
  updateStatus: (orderId, orderStatus, note) =>
    request(`/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ orderStatus, note }) }),
};

export const paymentAPI = {
  getConfig: () => request("/payments/config"),
  submit: (payload) => request("/payments/submit", { method: "POST", body: JSON.stringify(payload) }),
  getOrderPayments: (orderId) => request(`/payments/order/${orderId}`),
  getAll: (params) => request(`/payments${buildQuery(params)}`),
  verify: (paymentId, action, adminNote) =>
    request(`/payments/${paymentId}/verify`, { method: "PATCH", body: JSON.stringify({ action, adminNote }) }),
};

export const inventoryAPI = {
  getSummary: () => request("/inventory/summary"),
  getLogs: (params) => request(`/inventory/logs${buildQuery(params)}`),
  updateStock: (productId, payload) =>
    request(`/inventory/${productId}/stock`, { method: "PATCH", body: JSON.stringify(payload) }),
};

export const serviceAPI = {
  createRequest: (payload) => request("/services/requests", { method: "POST", body: JSON.stringify(payload) }),
  getMyRequests: () => request("/services/my-requests"),
  getAllRequests: (params) => request(`/services/requests${buildQuery(params)}`),
  getAllLabours: () => request("/services/labours"),
  assignLabour: (requestId, payload) =>
    request(`/services/requests/${requestId}/assign`, { method: "PATCH", body: JSON.stringify(payload) }),
  getLabourProfile: () => request("/services/labour/profile"),
  updateLabourProfile: (payload) =>
    request("/services/labour/profile", { method: "PUT", body: JSON.stringify(payload) }),
  getLabourJobs: () => request("/services/labour/jobs"),
  respondToJob: (requestId, action, note) =>
    request(`/services/labour/jobs/${requestId}/respond`, { method: "PATCH", body: JSON.stringify({ action, note }) }),
  updateJobProgress: (requestId, status, note) =>
    request(`/services/labour/jobs/${requestId}/progress`, { method: "PATCH", body: JSON.stringify({ status, note }) }),
};

export const adminAPI = {
  getDashboard: () => request("/admin/dashboard"),
  getFinancials: () => request("/admin/financials"),
  submitEnquiry: (payload) => request("/admin/enquiries", { method: "POST", body: JSON.stringify(payload) }),
  getEnquiries: () => request("/admin/enquiries"),
  updateEnquiry: (enquiryId, status, adminNote) =>
    request(`/admin/enquiries/${enquiryId}`, { method: "PATCH", body: JSON.stringify({ status, adminNote }) }),
};
