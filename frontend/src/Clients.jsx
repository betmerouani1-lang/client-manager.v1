// src/Clients.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ClientDocuments from './components/ClientDocuments';
import { useClients } from './hooks/useClients';

export default function Clients() {
  const navigate = useNavigate();

  const {
    paginatedClients,
    clientStats,
    loading,
    search,
    page,
    totalPages,
    setSearch,
    setPage,
    createClient,
    updateClient,
    deleteClient,
  } = useClients();

  const [showModal, setShowModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [form, setForm] = useState({
    _id: '',
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    wilaya: '',
  });

  const [deleteId, setDeleteId] = useState(null);

  const openAdd = () => {
    setIsEdit(false);
    setForm({
      _id: '',
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      wilaya: '',
    });
    setShowModal(true);
  };

  const openEdit = c => {
    setIsEdit(true);
    setForm({
      _id: c._id,
      firstName: c.firstName || c.name || '',
      lastName: c.lastName || c.surname || '',
      phone: c.phone || '',
      email: c.email || '',
      wilaya: c.wilaya || '',
    });
    setShowModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    const success = await deleteClient(deleteId);
    if (success) {
      setDeleteId(null);
    }
  };

  const handleSave = async () => {
    const { _id, firstName, lastName, phone, email, wilaya } = form;

    if (!firstName.trim() || !lastName.trim() || !phone.trim()) {
      toast.error('Le prénom, le nom et le téléphone sont requis');
      return;
    }

    const clientData = { firstName, lastName, phone, email, wilaya };
    let success;

    if (isEdit) {
      success = await updateClient(_id, clientData);
    } else {
      success = await createClient(clientData);
    }

    if (success) {
      setShowModal(false);
    }
  };

  const renderTableBody = () => {
    if (loading) {
      return (
        <div className="text-center py-16">
          <div className="inline-flex items-center gap-3 px-8 py-4 bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20">
            <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
            <span className="text-xl text-white font-semibold">Chargement des clients...</span>
          </div>
        </div>
      );
    }

    if (paginatedClients.length === 0) {
      return <div className="text-center text-white/60 text-xl py-16">No clients found.</div>;
    }

    return paginatedClients.map((c, idx) => {
      const stat = clientStats.find(s => String(s.clientId) === String(c._id)) || {
        numProjects: 0,
        totalPrice: 0,
        remainingBalance: 0,
      };
      return (
        <div
          key={c._id}
          className={`grid grid-cols-8 items-center px-6 py-4 hover:bg-white/10 transition-all duration-200 ${
            idx !== paginatedClients.length - 1 ? 'border-b border-white/10' : ''
          }`}
        >
          <div className="font-semibold text-white">
            {(c.firstName || c.name)?.toUpperCase()} {(c.lastName || c.surname)?.toUpperCase()}
          </div>
          <div className="text-white/80">
            {c.phone || <span className="italic text-white/40">—</span>}
          </div>
          <div className="text-white/80">
            {c.email || <span className="italic text-white/40">—</span>}
          </div>
          <div className="text-white/80">
            {c.wilaya || <span className="italic text-white/40">—</span>}
          </div>
          <div className="text-white font-semibold">{stat.numProjects}</div>
          <div className="text-white font-semibold">{stat.totalPrice.toLocaleString()} DA</div>
          <div className="text-white font-semibold">
            {stat.remainingBalance.toLocaleString()} DA
          </div>
          <div className="flex justify-center gap-2">
            <button
              onClick={() => openEdit(c)}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-lg text-sm font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
            >
              ✏️ Modifier
            </button>
            <button
              onClick={() => setDeleteId(c._id)}
              className="px-4 py-2 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-lg text-sm font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
            >
              🗑️ Supprimer
            </button>
          </div>
        </div>
      );
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div
          className="absolute top-1/2 -left-40 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: '1s' }}
        ></div>
        <div
          className="absolute -bottom-40 right-1/3 w-80 h-80 bg-pink-500/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: '2s' }}
        ></div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-8 overflow-auto relative z-10">
        <ToastContainer position="top-right" autoClose={3000} />

        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
            <button
              onClick={() => navigate(-1)}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
            >
              ← Retour
            </button>
            <h1 className="text-4xl font-extrabold text-white drop-shadow-lg">✨ Clients</h1>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
            >
              🏠 Accueil
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
            <button
              onClick={openAdd}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg transition-all duration-300 transform hover:scale-105"
            >
              ✨ + Ajouter un client
            </button>
            <input
              type="text"
              placeholder="Rechercher des clients..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="flex-1 border border-white/20 rounded-xl px-4 py-3 text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all text-lg"
            />
          </div>

          {/* Table */}
          <div className="bg-white/10 backdrop-blur-2xl rounded-t-2xl shadow-2xl overflow-hidden border border-white/20">
            <div className="grid grid-cols-8 font-bold text-white px-6 py-4 bg-white/5 backdrop-blur-sm">
              <div className="text-sm uppercase tracking-wider text-white/80">Nom</div>
              <div className="text-sm uppercase tracking-wider text-white/80">Téléphone</div>
              <div className="text-sm uppercase tracking-wider text-white/80">Email</div>
              <div className="text-sm uppercase tracking-wider text-white/80">Wilaya</div>
              <div className="text-sm uppercase tracking-wider text-white/80">Projets</div>
              <div className="text-sm uppercase tracking-wider text-white/80">Total</div>
              <div className="text-sm uppercase tracking-wider text-white/80">Crédit</div>
              <div className="text-center text-sm uppercase tracking-wider text-white/80">
                Actions
              </div>
            </div>

            <div className="bg-transparent">{renderTableBody()}</div>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                    page === i + 1
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg'
                      : 'bg-white/10 hover:bg-white/20 text-white/80 backdrop-blur-sm border border-white/20'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MODAL STYLING - Glassmorphism */}
      {showModal && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
        >
          <div className="bg-white/10 backdrop-blur-2xl p-8 rounded-2xl w-full max-w-lg shadow-2xl border border-white/20" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-6 text-white">
              {isEdit ? '✏️ Modifier le client' : '✨ Ajouter un client'}
            </h3>
            <input
              className="border border-white/20 rounded-xl px-4 py-3 mb-4 w-full text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all text-lg uppercase"
              placeholder="Prénom *"
              value={form.firstName}
              onChange={e => setForm({ ...form, firstName: e.target.value.toUpperCase() })}
            />
            <input
              className="border border-white/20 rounded-xl px-4 py-3 mb-4 w-full text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all text-lg uppercase"
              placeholder="Nom *"
              value={form.lastName}
              onChange={e => setForm({ ...form, lastName: e.target.value.toUpperCase() })}
            />
            <input
              className="border border-white/20 rounded-xl px-4 py-3 mb-4 w-full text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all text-lg"
              placeholder="Téléphone *"
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
            />
            <input
              className="border border-white/20 rounded-xl px-4 py-3 mb-4 w-full text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all text-lg"
              placeholder="Email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />
            <input
              className="border border-white/20 rounded-xl px-4 py-3 mb-4 w-full text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all text-lg"
              placeholder="Wilaya"
              value={form.wilaya}
              onChange={e => setForm({ ...form, wilaya: e.target.value })}
            />

            {isEdit && form._id && (
              <div className="mt-4">
                <ClientDocuments clientId={form._id} />
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all duration-300 backdrop-blur-sm border border-white/20"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
              >
                ✅ Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteId && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={(e) => e.target === e.currentTarget && setDeleteId(null)}
        >
          <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl w-full max-w-sm shadow-2xl border border-white/20 text-center" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-rose-400 mb-4 flex items-center justify-center gap-2">
              <span className="text-2xl">⚠️</span> Confirmer la suppression
            </h3>
            <p className="mb-6 text-white/80">
              Êtes-vous sûr de vouloir supprimer ce client ? Cette action ne peut pas être annulée.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all duration-300 backdrop-blur-sm border border-white/20"
              >
                Annuler
              </button>
              <button
                onClick={confirmDelete}
                className="px-6 py-2.5 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
              >
                🗑️ Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
