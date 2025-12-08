import { useState, useCallback, useEffect, useMemo } from 'react';
import { projectService } from '../services/projectService';
import { toast } from 'react-toastify';

export const useClients = () => {
  const [clients, setClients] = useState([]);
  const [clientStats, setClientStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.getClients();
      const clientList = Array.isArray(data) ? data : data.clients || [];
      setClients(clientList);
    } catch (err) {
      console.error(err);
      toast.error('Échec du chargement des clients');
      setClients([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const data = await projectService.getClientStats();
      if (Array.isArray(data)) {
        setClientStats(data);
      } else if (data && Array.isArray(data.stats)) {
        setClientStats(data.stats);
      } else {
        setClientStats([]);
      }
    } catch (err) {
      console.error(err);
      setClientStats([]);
    }
  }, []);

  const createClient = async clientData => {
    try {
      const newClient = await projectService.createClient(clientData);
      toast.success('Client ajouté avec succès !');
      setClients(prev => [...prev, newClient]);
      fetchClients();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };

  const updateClient = async (id, clientData) => {
    try {
      const updatedClient = await projectService.updateClient(id, clientData);
      toast.success('Client mis à jour avec succès !');
      setClients(prev => prev.map(c => c._id === id ? updatedClient : c));
      fetchClients();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };

  const deleteClient = async id => {
    try {
      await projectService.deleteClient(id);
      toast.success('Client supprimé avec succès !');
      setClients(prev => prev.filter(c => c._id !== id));
      fetchClients();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };

  useEffect(() => {
    fetchClients();
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredClients = useMemo(() => {
    if (!search.trim()) return clients;
    const s = search.trim().toLowerCase();
    return clients.filter(
      c =>
        (c.firstName && c.firstName.toLowerCase().includes(s)) ||
        (c.lastName && c.lastName.toLowerCase().includes(s)) ||
        (c.phone && c.phone.toLowerCase().includes(s)) ||
        (c.email && c.email.toLowerCase().includes(s)) ||
        (c.wilaya && c.wilaya.toLowerCase().includes(s))
    );
  }, [clients, search]);

  const paginatedClients = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredClients.slice(start, start + limit);
  }, [filteredClients, page, limit]);

  const totalPages = Math.ceil(filteredClients.length / limit);

  return {
    clients,
    filteredClients,
    paginatedClients,
    clientStats,
    loading,
    search,
    page,
    limit,
    totalPages,
    setSearch,
    setPage,
    setLimit,
    refreshClients: fetchClients,
    refreshStats: fetchStats,
    createClient,
    updateClient,
    deleteClient,
  };
};
