export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    ME: '/auth/me',
  },
  CATEGORIES: '/categories',
  TICKETS: {
    BASE: '/tickets',
    DETAIL: (id) => `/tickets/${id}`,
    STATUS: (id) => `/tickets/${id}/status`,
    COMMENTS: (id) => `/tickets/${id}/comments`,
    REOPEN: (id) => `/tickets/${id}/reopen`,
  },
  STAFF: {
    TICKETS: '/staff/tickets',
  },
  ADMIN: {
    TICKETS: '/admin/tickets',
    MONTHLY_REPORT: '/admin/reports/monthly',
  },
  NOTIFICATIONS: '/notifications',
};
