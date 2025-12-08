const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const statsService = {
  getClientStats: async () => {
    const res = await fetch(`${API_BASE}/api/stats/client`);
    if (!res.ok) throw new Error('Failed to fetch client stats');
    return await res.json();
  },
};
