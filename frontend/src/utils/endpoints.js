// Centralized API Endpoints according to AGENTS.md rules
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    PROFILE: "/auth/profile",
  },
  PUBLIC: {
    SETTINGS: "/public/settings",
    STATS: "/public/stats",
    CATEGORIES: "/public/categories",
    SERVICES: "/public/services",
    TRACK_ORDER: (code) => `/public/track-order/${code}`,
    CHECK_TRACK_ORDER: (code) => `/public/track-order/${code}/check-status`,
  },
  USER: {
    ORDERS: {
      LIST: "/orders",
      CREATE: "/orders",
      CHECK_STATUS: (id) => `/orders/${id}/check-status`,
      REFILL: (id) => `/orders/${id}/refill`,
    },
    DEPOSITS: {
      LIST: "/deposits",
      CREATE: "/deposits",
      PROOF: (id) => `/deposits/${id}/proof`,
    },
    BALANCE: {
      MUTATIONS: "/balance/mutations",
    },
  },
  ADMIN: {
    DASHBOARD: "/admin/dashboard",
    SERVICES: {
      LIST: "/admin/services",
      CATEGORIES: "/admin/services/categories",
      UPDATE: (id) => `/admin/services/${id}`,
      DELETE: (id) => `/admin/services/${id}`,
      BULK_MARKUP: "/admin/services/bulk-markup",
      BULK_VISIBILITY: "/admin/services/bulk-visibility",
      BULK_DELETE: "/admin/services/bulk-delete",
      SYNC_JAP: "/admin/services/sync-jap",
    },
    ORDERS: {
      LIST: "/admin/orders",
      UPDATE_STATUS: (id) => `/admin/orders/${id}/status`,
      DELETE: (id) => `/admin/orders/${id}`,
      BULK_DELETE: "/admin/orders/bulk-delete",
      SYNC_STATUS_JAP: "/admin/orders/sync-jap-status",
    },
    DEPOSITS: {
      LIST: "/admin/deposits",
      APPROVE: (id) => `/admin/deposits/${id}/approve`,
      REJECT: (id) => `/admin/deposits/${id}/reject`,
      DELETE: (id) => `/admin/deposits/${id}`,
      BULK_DELETE: "/admin/deposits/bulk-delete",
    },
    USERS: {
      LIST: "/admin/users",
      UPDATE: (id) => `/admin/users/${id}`,
      ADJUST_BALANCE: (id) => `/admin/users/${id}/balance`,
      UPDATE_STATUS: (id) => `/admin/users/${id}/status`,
      DELETE: (id) => `/admin/users/${id}`,
      BULK_DELETE: "/admin/users/bulk-delete",
    },
    SETTINGS: {
      GET: "/admin/settings",
      UPDATE: "/admin/settings",
      TEST_JAP: "/admin/settings/test-jap",
    },
  },
};
