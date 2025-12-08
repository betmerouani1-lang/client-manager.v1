import { useState, useCallback, useEffect } from 'react';
import { projectService } from '../services/projectService';
import { toast } from 'react-toastify';
import { useDebounce } from './useDebounce';

export const useProjects = () => {
  // State
  const [projects, setProjects] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Reference Data
  const [clients, setClients] = useState([]);
  const [architects, setArchitects] = useState([]);
  const [planTypes, setPlanTypes] = useState([]);
  const [phases, setPhases] = useState([]);

  const debouncedSearch = useDebounce(search, 300);

  // Fetch Projects
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit,
        search: debouncedSearch,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        dateFrom,
        dateTo,
      };
      const data = await projectService.getAll(params);
      const arr = Array.isArray(data) ? data : data.data || [];
      const tot = Array.isArray(data) ? arr.length : data.total || arr.length;
      setProjects(arr);
      setTotal(tot);
    } catch (err) {
      console.error(err);
      toast.error('Échec du chargement des projets');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, dateFrom, dateTo]);

  // Fetch Reference Data
  const fetchRefData = useCallback(async () => {
    try {
      const [clientsData, architectsData, planConfig] = await Promise.all([
        projectService.getClients(),
        projectService.getArchitects(),
        projectService.getPlanConfig(),
      ]);

      setClients(Array.isArray(clientsData) ? clientsData : clientsData.clients || []);
      setArchitects(
        Array.isArray(architectsData) ? architectsData : architectsData.architects || []
      );
      setPlanTypes(planConfig.planTypes || []);
      setPhases(planConfig.phases || []);
    } catch (err) {
      console.error(err);
      // toast.error("Erreur lors du chargement des données de référence");
    }
  }, []);

  // CRUD Operations
  const createProject = async projectData => {
    try {
      const newProject = await projectService.create(projectData);
      toast.success('Projet créé avec succès !');
      setProjects(prev => [newProject, ...prev]);
      fetchProjects();
      return newProject; // Return the created project for linking
    } catch (err) {
      toast.error(err.message);
      return null;
    }
  };

  const linkPlanToProject = async (generatedCode, projectId, projectName) => {
    try {
      await projectService.linkPlanToProject(generatedCode, projectId, projectName);
      return true;
    } catch (err) {
      console.error('Failed to link plan to project:', err);
      return false;
    }
  };

  const updateProject = async (id, projectData) => {
    try {
      const updatedProject = await projectService.update(id, projectData);
      toast.success('Projet mis à jour avec succès !');
      setProjects(prev => prev.map(p => p._id === id ? updatedProject : p));
      fetchProjects();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };

  const deleteProject = async (id, password) => {
    try {
      await projectService.delete(id, password);
      toast.success('Projet supprimé avec succès !');
      setProjects(prev => prev.filter(p => p._id !== id));
      fetchProjects();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };

  // Initial Load
  useEffect(() => {
    fetchRefData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, debouncedSearch, statusFilter, dateFrom, dateTo]);

  return {
    // State
    projects,
    total,
    loading,
    page,
    limit,
    search,
    statusFilter,
    dateFrom,
    dateTo,
    clients,
    architects,
    planTypes,
    phases,

    // Setters
    setPage,
    setLimit,
    setSearch,
    setStatusFilter,
    setDateFrom,
    setDateTo,
    setClients, // Exposed for optimistic updates if needed
    setArchitects,

    // Actions
    refreshProjects: fetchProjects,
    refreshRefData: fetchRefData,
    createProject,
    updateProject,
    deleteProject,

    // Additional Actions
    createClient: async data => {
      try {
        const newClient = await projectService.createClient(data);
        setClients(prev => [...prev, newClient]);
        return newClient;
      } catch (err) {
        toast.error(err.message);
        return null;
      }
    },
    createArchitect: async data => {
      try {
        const newArch = await projectService.createArchitect(data);
        setArchitects(prev => [...prev, newArch]);
        return newArch;
      } catch (err) {
        toast.error(err.message);
        return null;
      }
    },
    generatePlanCode: async data => {
      try {
        return await projectService.generatePlanCode(data);
      } catch (err) {
        toast.error(err.message);
        return null;
      }
    },
    linkPlanToProject,
    // Document actions can be called directly from service or added here if state is needed
    getProjectDocuments: projectService.getDocuments,
    uploadDocument: projectService.uploadDocument,
  };
};
