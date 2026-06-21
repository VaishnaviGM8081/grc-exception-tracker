const BASE = "/api"

export const api = {
  getStats: () => fetch(`${BASE}/stats`).then(r => {
    if (!r.ok) throw new Error("Failed to fetch dashboard stats");
    return r.json();
  }),
  
  getTrend: () => fetch(`${BASE}/stats/trend`).then(r => {
    if (!r.ok) throw new Error("Failed to fetch request trends");
    return r.json();
  }),
  
  getExceptions: (params) => {
    const cleaned = {};
    for (const k in params) {
      if (params[k] !== undefined && params[k] !== null && params[k] !== "") {
        cleaned[k] = params[k];
      }
    }
    return fetch(`${BASE}/exceptions?${new URLSearchParams(cleaned)}`).then(r => {
      if (!r.ok) throw new Error("Failed to fetch exception records");
      return r.json();
    });
  },
  
  getException: (id) => fetch(`${BASE}/exceptions/${id}`).then(r => {
    if (!r.ok) throw new Error(`Failed to fetch exception details for ${id}`);
    return r.json();
  }),
  
  getAlerts: (params) => {
    const cleaned = {};
    for (const k in params) {
      if (params[k] !== undefined && params[k] !== null && params[k] !== "") {
        cleaned[k] = params[k];
      }
    }
    return fetch(`${BASE}/alerts?${new URLSearchParams(cleaned)}`).then(r => {
      if (!r.ok) throw new Error("Failed to fetch alerts");
      return r.json();
    });
  },
  
  dismissAlert: (id) => fetch(`${BASE}/alerts/${id}/dismiss`, { method: 'POST' }).then(r => {
    if (!r.ok) throw new Error("Failed to dismiss alert");
    return r.json();
  }),
  
  getHeatmap: () => fetch(`${BASE}/heatmap`).then(r => {
    if (!r.ok) throw new Error("Failed to fetch risk heatmap");
    return r.json();
  }),
  
  getExpiryTimeline: () => fetch(`${BASE}/expiry-timeline`).then(r => {
    if (!r.ok) throw new Error("Failed to fetch expiry timeline");
    return r.json();
  }),
  
  exportCsv: () => window.open(`${BASE}/export/csv`),
  exportPdf: () => window.open(`${BASE}/export/pdf`),
  
  getAuditSummary: () => fetch(`${BASE}/export/audit-summary`).then(r => {
    if (!r.ok) throw new Error("Failed to fetch audit summary report");
    return r.json();
  }),
}
