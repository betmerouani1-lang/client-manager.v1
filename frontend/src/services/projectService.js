// src/services/projectService.js
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const getAuthHeadersMultipart = () => {
  const token = localStorage.getItem('authToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const projectService = {
  // Projects
  getAll: async params => {
    const url = new URL(`${API_BASE}/api/projects`);
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
          url.searchParams.append(key, params[key]);
        }
      });
    }
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Échec du chargement des projets');
    return await res.json();
  },

  create: async projectData => {
    const res = await fetch(`${API_BASE}/api/projects/add`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(projectData),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Échec de la création du projet');
    }
    return await res.json();
  },

  update: async (id, projectData) => {
    const res = await fetch(`${API_BASE}/api/projects/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(projectData),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Échec de la mise à jour du projet');
    }
    return await res.json();
  },

  delete: async (id, password) => {
    const res = await fetch(`${API_BASE}/api/projects/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Échec de la suppression du projet');
    }
    return await res.json();
  },

  // Documents
  getDocuments: async projectId => {
    const res = await fetch(`${API_BASE}/api/projects/${projectId}/documents`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Échec du chargement des documents');
    return await res.json();
  },

  uploadDocument: async (projectId, formData) => {
    const res = await fetch(`${API_BASE}/api/projects/${projectId}/documents`, {
      method: 'POST',
      headers: getAuthHeadersMultipart(), // No Content-Type for FormData
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Échec du téléchargement du document');
    }
    return await res.json();
  },

  // Plans
  generatePlanCode: async data => {
    const res = await fetch(`${API_BASE}/api/plans/generate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Échec de la génération du code');
    }
    return await res.json();
  },

  linkPlanToProject: async (generatedCode, projectId, projectName) => {
    const res = await fetch(`${API_BASE}/api/plans/link/${encodeURIComponent(generatedCode)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ projectId, projectName }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Échec de la liaison du plan au projet');
    }
    return await res.json();
  },

  getPlansByProject: async projectId => {
    const res = await fetch(`${API_BASE}/api/plans/by-project/${projectId}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Échec du chargement des plans');
    return await res.json();
  },

  getPlanConfig: async () => {
    const res = await fetch(`${API_BASE}/api/plans/config`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Échec du chargement de la configuration');
    return await res.json();
  },

  // Reference Data (Clients/Architects) - Ideally move to separate services later
  getClients: async () => {
    const res = await fetch(`${API_BASE}/clients`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Échec du chargement des clients');
    return await res.json();
  },

  getArchitects: async () => {
    const res = await fetch(`${API_BASE}/architects`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Échec du chargement des architectes');
    return await res.json();
  },

  createClient: async clientData => {
    const res = await fetch(`${API_BASE}/clients/add`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(clientData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Échec de la création du client');
    }
    return await res.json();
  },

  updateClient: async (id, clientData) => {
    const res = await fetch(`${API_BASE}/clients/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(clientData),
    });
    if (!res.ok) throw new Error('Failed to update client');
    return await res.json();
  },

  deleteClient: async id => {
    const headers = {
      ...getAuthHeaders()
    };
    const res = await fetch(`${API_BASE}/clients/${id}`, {
      method: 'DELETE',
      headers,
    });
    if (!res.ok) throw new Error('Failed to delete client');
    return await res.json();
  },

  getClientStats: async () => {
    const res = await fetch(`${API_BASE}/clients/stats`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch client stats');
    return await res.json();
  },

  createArchitect: async architectData => {
    const res = await fetch(`${API_BASE}/architects/add`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders()
      },
      body: JSON.stringify(architectData),
    });
    if (!res.ok) throw new Error('Failed to create architect');
    return await res.json();
  },
};
