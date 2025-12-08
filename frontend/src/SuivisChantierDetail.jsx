import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate as formatDateUtil, formatDateLong, formatDateTime } from './utils/dateUtils';

const API_BASE = 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',

  };
};

function SuivisChantierDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  // États
  const [cashflow, setCashflow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const transactionsPerPage = 10;

  // Export filters
  const [exportType, setExportType] = useState('all'); // 'all', 'income', 'expense'
  const [exportMonth, setExportMonth] = useState('');
  const [exportYear, setExportYear] = useState('');

  // Transaction filters
  const [filterType, setFilterType] = useState('all'); // 'all', 'income', 'expense'
  const [filterCategory, setFilterCategory] = useState('all');

  // Categories
  const [categories, setCategories] = useState({ income: [], expense: [] });

  // Form états
  const [transactionType, setTransactionType] = useState('income');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [spentByType, setSpentByType] = useState('architect');
  const [spentByName, setSpentByName] = useState('');
  const [attachment, setAttachment] = useState(null);

  const fetchCashflow = React.useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/cashflows/${id}`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error('Erreur lors du chargement');

      const data = await response.json();
      setCashflow(data);
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors du chargement du suivi');
      navigate('/suivis-chantier');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/categories`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error('Erreur');

      const data = await response.json();
      setCategories(data);
    } catch (error) {
      console.error('Erreur catégories:', error);
      // Use defaults if fetch fails
      setCategories({
        income: ['Paiement client', 'Avance', 'Acompte', 'Solde final', 'Autre'],
        expense: [
          'Matériaux',
          "Main d'œuvre",
          'Sous-traitance',
          'Location équipement',
          'Transport',
          'Fournitures',
          'Services',
          'Autre',
        ],
      });
    }
  };

  useEffect(() => {
    fetchCashflow();
    fetchCategories();
  }, [fetchCashflow]);

  const handleAddTransaction = async e => {
    e.preventDefault();

    if (!amount || !category) {
      toast.error('Montant et catégorie sont requis');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('type', transactionType);
      formData.append('amount', amount);
      formData.append('category', category);
      formData.append('description', description);

      if (transactionType === 'expense') {
        formData.append('spentByType', spentByType);
        formData.append('spentByName', spentByName || cashflow.architectName);
      }

      if (attachment) {
        formData.append('attachment', attachment);
      }

      const response = await fetch(`${API_BASE}/api/cashflows/${id}/transactions`, {
        method: 'POST',
        headers: {
          Authorization: getAuthHeaders().Authorization,
          'x-manager-pass': getAuthHeaders()['x-manager-pass'],
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur');
      }

      toast.success('Transaction ajoutée avec succès!');
      setShowAddTransaction(false);
      resetForm();
      fetchCashflow();
    } catch (error) {
      console.error('Erreur:', error);
      toast.error(error.message);
    }
  };

  const handleDeleteTransaction = async transactionId => {
    const confirmation = window.prompt(
      'Pour supprimer cette transaction, tapez SUPPRIMER:'
    );

    if (!confirmation) {
      return;
    }

    if (confirmation.toUpperCase() !== 'SUPPRIMER') {
      toast.error('Tapez SUPPRIMER pour confirmer');
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE}/api/cashflows/${id}/transactions/${transactionId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) throw new Error('Erreur lors de la suppression');

      toast.success('Transaction supprimée');
      fetchCashflow();
    } catch (error) {
      console.error('Erreur:', error);
      toast.error(error.message);
    }
  };

  const resetForm = () => {
    setTransactionType('income');
    setAmount('');
    setCategory('');
    setDescription('');
    setSpentByType('architect');
    setSpentByName('');
    setAttachment(null);
  };

  const formatCurrency = amount => {
    return new Intl.NumberFormat('fr-DZ', {
      style: 'currency',
      currency: 'DZD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatDate = date => {
    return formatDateTime(new Date(date));
  };

  const handleExportPDF = async () => {
    try {
      // Fetch logo and app name
      const [logoBlob, appNameData] = await Promise.all([
        fetch(`${API_BASE}/api/director/logo`)
          .then(res => (res.ok ? res.blob() : null))
          .catch(() => null),
        fetch(`${API_BASE}/config/app-name`)
          .then(res => (res.ok ? res.json() : { appName: 'ARCHISTAR Manager' }))
          .catch(() => ({ appName: 'ARCHISTAR Manager' })),
      ]);

      const appName = appNameData.appName || 'ARCHISTAR Manager';

      // Convert logo to base64
      let logoBase64 = null;
      if (logoBlob) {
        logoBase64 = await new Promise(resolve => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(logoBlob);
        });
      }

      // PDF-safe currency formatter (no spaces)
      const formatPDFCurrency = amount => {
        return new Intl.NumberFormat('fr-DZ', {
          style: 'currency',
          currency: 'DZD',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        })
          .format(amount || 0)
          .replace(/\s/g, ' '); // Use non-breaking space
      };

      // Filter transactions based on export settings
      let transactionsToExport = cashflow.transactions || [];

      // Filter by type
      if (exportType === 'income') {
        transactionsToExport = transactionsToExport.filter(t => t.type === 'income');
      } else if (exportType === 'expense') {
        transactionsToExport = transactionsToExport.filter(t => t.type === 'expense');
      }

      // Filter by month/year
      if (exportMonth || exportYear) {
        transactionsToExport = transactionsToExport.filter(t => {
          const date = new Date(t.createdAt);
          const monthMatch = !exportMonth || date.getMonth() + 1 === parseInt(exportMonth);
          const yearMatch = !exportYear || date.getFullYear() === parseInt(exportYear);
          return monthMatch && yearMatch;
        });
      }

      if (transactionsToExport.length === 0) {
        toast.warning('Aucune transaction à exporter avec ces filtres');
        return;
      }

      // Calculate totals
      const totalEntrees = transactionsToExport
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + (t.amount || 0), 0);
      const totalSorties = transactionsToExport
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + (t.amount || 0), 0);

      const doc = new jsPDF();

      // === PROFESSIONAL HEADER ===
      // App name (left side)
      doc.setFontSize(18);
      doc.setFont(undefined, 'bold');
      doc.text(appName, 14, 15);

      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      doc.text('Suivi Financier des Chantiers', 14, 21);

      // Add logo if available (right side, maintaining aspect ratio)
      if (logoBase64) {
        const img = new Image();
        img.src = logoBase64;
        const logoHeight = 25;
        const logoWidth = (img.width / img.height) * logoHeight;
        doc.addImage(logoBase64, 'PNG', 196 - logoWidth, 8, logoWidth, logoHeight);
      }

      // === DOCUMENT TITLE ===
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('TRANSACTIONS - SUIVI CHANTIER', 105, 45, { align: 'center' });

      // Separator line
      doc.setDrawColor(71, 85, 105);
      doc.setLineWidth(0.5);
      doc.line(14, 50, 196, 50);

      // === PROJECT INFO SECTION ===
      doc.setFont(undefined, 'normal');
      doc.setFontSize(10);

      let yPos = 58;

      // Project name
      doc.setFont(undefined, 'bold');
      doc.text('Projet:', 14, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(cashflow.projectName || '-', 35, yPos);

      // Client
      yPos += 6;
      doc.setFont(undefined, 'bold');
      doc.text('Client:', 14, yPos);
      doc.setFont(undefined, 'normal');
      const clientName = cashflow.clientId
        ? `${cashflow.clientId.firstName} ${cashflow.clientId.lastName}`
        : cashflow.clientName || '-';
      doc.text(clientName, 35, yPos);

      // Architect (if exists)
      if (cashflow.architectId || cashflow.architectName) {
        yPos += 6;
        doc.setFont(undefined, 'bold');
        doc.text('Architecte:', 14, yPos);
        doc.setFont(undefined, 'normal');
        const architectName = cashflow.architectId
          ? `${cashflow.architectId.firstName} ${cashflow.architectId.lastName}`
          : cashflow.architectName;
        doc.text(architectName, 35, yPos);
      }

      // Export info (right side)
      yPos = 58;
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text(`Exporté le: ${formatDateLong(new Date())}`, 196, yPos, { align: 'right' });

      yPos += 5;
      let filterText = 'Filtre: ';
      if (exportType === 'income') filterText += 'Entrées seulement';
      else if (exportType === 'expense') filterText += 'Sorties seulement';
      else filterText += 'Toutes les transactions';
      doc.text(filterText, 196, yPos, { align: 'right' });

      if (exportMonth || exportYear) {
        yPos += 5;
        const monthNames = [
          '',
          'Janvier',
          'Février',
          'Mars',
          'Avril',
          'Mai',
          'Juin',
          'Juillet',
          'Août',
          'Septembre',
          'Octobre',
          'Novembre',
          'Décembre',
        ];
        const monthName = exportMonth ? monthNames[parseInt(exportMonth)] : '';
        const periodText = `Période: ${monthName} ${exportYear || ''}`.trim();
        doc.text(periodText, 196, yPos, { align: 'right' });
      }

      // Reset text color
      doc.setTextColor(0, 0, 0);

      // === SUMMARY BOX ===
      yPos = Math.max(70, yPos + 10);

      doc.setFillColor(245, 247, 250); // light gray
      doc.roundedRect(14, yPos, 182, 18, 2, 2, 'F');

      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');

      // Total Entrées (green)
      doc.setTextColor(34, 197, 94); // green-600
      doc.text('Total Entrées:', 20, yPos + 6);
      doc.text(formatPDFCurrency(totalEntrees), 20, yPos + 12);

      // Total Sorties (red)
      doc.setTextColor(220, 38, 38); // red-600
      doc.text('Total Sorties:', 80, yPos + 6);
      doc.text(formatPDFCurrency(totalSorties), 80, yPos + 12);

      // Solde (blue or red)
      const solde = totalEntrees - totalSorties;
      if (solde >= 0) {
        doc.setTextColor(79, 70, 229); // indigo-600
      } else {
        doc.setTextColor(220, 38, 38); // red-600
      }
      doc.text('Solde:', 145, yPos + 6);
      doc.text(formatPDFCurrency(solde), 145, yPos + 12);

      // Reset text color
      doc.setTextColor(0, 0, 0);

      yPos += 22;

      // Table
      autoTable(doc, {
        startY: yPos + 5,
        head: [['Date', 'Type', 'Montant', 'Catégorie', 'Dépensé par', 'Description', 'Solde']],
        body: transactionsToExport.map(t => [
          formatDateUtil(new Date(t.createdAt)),
          t.type === 'income' ? 'Entrée' : 'Sortie',
          formatPDFCurrency(t.amount),
          t.category || '-',
          t.spentBy?.name || '-',
          (t.description || '-').substring(0, 30),
          formatPDFCurrency(t.balance || 0),
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [71, 85, 105] }, // slate-700
        columnStyles: {
          2: { halign: 'right', fontStyle: 'bold' },
          6: { halign: 'right', fontStyle: 'bold' },
        },
        didParseCell: function (data) {
          // Color code the type column
          if (data.column.index === 1 && data.section === 'body') {
            const type = transactionsToExport[data.row.index].type;
            if (type === 'income') {
              data.cell.styles.textColor = [34, 197, 94]; // green-600
            } else {
              data.cell.styles.textColor = [220, 38, 38]; // red-600
            }
          }
        },
      });

      // Filename with filters
      let filename = `transactions-${cashflow.projectName || 'projet'}`;
      if (exportType !== 'all') {
        filename += `-${exportType === 'income' ? 'entrees' : 'sorties'}`;
      }
      if (exportMonth || exportYear) {
        filename += `-${exportMonth || 'tous'}-${exportYear || 'tous'}`;
      }
      filename += `.pdf`;

      doc.save(filename.replace(/\s+/g, '-').toLowerCase());
      toast.success('PDF exporté avec succès!');
      setShowExportModal(false);
    } catch (err) {
      console.error('Export PDF error:', err);
      toast.error("Échec de l'exportation PDF");
    }
  };

  const handleStatusChange = async newStatus => {
    try {
      const res = await fetch(`${API_BASE}/api/cashflows/${id}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        toast.success('Statut mis à jour avec succès!');
        fetchCashflow(); // Refresh data
      } else {
        const data = await res.json();
        toast.error(data.error || 'Erreur lors de la mise à jour du statut');
      }
    } catch (err) {
      console.error('Error updating status:', err);
      toast.error('Erreur lors de la mise à jour du statut');
    }
  };

  const handleEditTransaction = transaction => {
    setEditingTransaction({
      id: transaction._id,
      type: transaction.type,
      amount: transaction.amount,
      category: transaction.category,
      description: transaction.description || '',
      date: transaction.date
        ? new Date(transaction.date).toISOString().split('T')[0]
        : new Date(transaction.createdAt).toISOString().split('T')[0],
      spentByType: transaction.spentBy?.type || 'architect',
      spentByName: transaction.spentBy?.name || '',
    });
  };

  const handleUpdateTransaction = async () => {
    if (!editingTransaction.amount || !editingTransaction.category) {
      toast.error('Montant et catégorie sont requis');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/cashflow/${id}/transactions/${editingTransaction.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          type: editingTransaction.type,
          amount: parseFloat(editingTransaction.amount),
          category: editingTransaction.category,
          description: editingTransaction.description,
          date: editingTransaction.date,
          spentBy: {
            type: editingTransaction.spentByType,
            name: editingTransaction.spentByName,
          },
        }),
      });

      if (res.ok) {
        toast.success('Transaction modifiée avec succès!');
        setEditingTransaction(null);
        fetchCashflow();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Erreur lors de la modification');
      }
    } catch (err) {
      console.error('Error updating transaction:', err);
      toast.error('Erreur lors de la modification de la transaction');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl text-gray-600">Chargement...</div>
      </div>
    );
  }

  if (!cashflow) {
    return null;
  }

  // Catégories prédéfinies
  // Filter transactions
  const filteredTransactions =
    cashflow?.transactions?.filter(t => {
      const matchesType = filterType === 'all' || t.type === filterType;
      const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
      return matchesType && matchesCategory;
    }) || [];

  // Get unique categories from current transactions
  const allCategories = [
    ...new Set([
      ...categories.income,
      ...categories.expense,
      ...(cashflow?.transactions || []).map(t => t.category),
    ]),
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      {/* En-tête */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/suivis-chantier')}
          className="text-indigo-400 hover:text-indigo-300 font-medium mb-4 flex items-center"
        >
          ← Retour aux suivis
        </button>

        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-gray-200">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-xl font-bold text-gray-800 mb-1">{cashflow.projectName}</h1>
              <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                <span>
                  👤 Client:{' '}
                  {cashflow.clientId
                    ? `${cashflow.clientId.firstName} ${cashflow.clientId.lastName}`
                    : cashflow.clientName || 'N/A'}
                </span>
                {(cashflow.architectId || cashflow.architectName) && (
                  <span>
                    👷 Architecte:{' '}
                    {cashflow.architectId
                      ? `${cashflow.architectId.firstName} ${cashflow.architectId.lastName}`
                      : cashflow.architectName}
                  </span>
                )}
              </div>
            </div>

            {/* Status Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowStatusMenu(!showStatusMenu)}
                className={`px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2 hover:opacity-80 transition ${cashflow.status === 'active'
                  ? 'bg-green-100 text-green-700'
                  : cashflow.status === 'completed'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-700'
                  }`}
              >
                {cashflow.status === 'active'
                  ? '✓ Actif'
                  : cashflow.status === 'completed'
                    ? '✓ Terminé'
                    : 'Archivé'}
                <span className="text-xs">▼</span>
              </button>

              {showStatusMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                  <div className="py-1">
                    <button
                      onClick={() => {
                        handleStatusChange('active');
                        setShowStatusMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-green-50 text-green-700 flex items-center gap-2"
                    >
                      <span className="w-3 h-3 rounded-full bg-green-500"></span>
                      Actif
                    </button>
                    <button
                      onClick={() => {
                        handleStatusChange('completed');
                        setShowStatusMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-blue-50 text-blue-700 flex items-center gap-2"
                    >
                      <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                      Terminé
                    </button>
                    <button
                      onClick={() => {
                        handleStatusChange('archived');
                        setShowStatusMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 text-gray-700 flex items-center gap-2"
                    >
                      <span className="w-3 h-3 rounded-full bg-gray-500"></span>
                      Archivé
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Statistiques financières */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-blue-50 rounded-lg p-3">
              <p className="text-xs text-gray-600 mb-0.5">Budget Initial</p>
              <p className="text-base font-bold text-blue-600">
                {formatCurrency(cashflow.initialBudget)}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-xs text-gray-600 mb-0.5">Cash IN</p>
              <p className="text-base font-bold text-green-600">
                {formatCurrency(cashflow.summary?.totalIncome)}
              </p>
            </div>
            <div className="bg-red-50 rounded-lg p-3">
              <p className="text-xs text-gray-600 mb-0.5">Cash OUT</p>
              <p className="text-base font-bold text-red-600">
                {formatCurrency(cashflow.summary?.totalExpense)}
              </p>
            </div>
            <div className="bg-indigo-50 rounded-lg p-3">
              <p className="text-sm text-gray-600 mb-1">Solde Actuel</p>
              <p
                className={`text-xl font-bold ${(cashflow.summary?.currentBalance || 0) >= 0 ? 'text-indigo-600' : 'text-red-600'
                  }`}
              >
                {formatCurrency(cashflow.summary?.currentBalance)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Boutons Actions */}
      <div className="mb-6 flex gap-3">
        <button
          onClick={() => setShowAddTransaction(true)}
          className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transform hover:scale-105 transition-all shadow-lg"
        >
          ➕ Ajouter une Transaction
        </button>
        <button
          onClick={() => setShowExportModal(true)}
          className="bg-red-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-red-700 transform hover:scale-105 transition-all shadow-lg flex items-center gap-2"
        >
          📄 Exporter PDF
        </button>
      </div>

      {/* Timeline des transactions */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            Transactions ({filteredTransactions.length || 0})
          </h2>

          {/* Filters */}
          <div className="flex gap-3">
            <select
              value={filterType}
              onChange={e => {
                setFilterType(e.target.value);
                setCurrentPage(1);
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">Tous types</option>
              <option value="income">Entrées 💵</option>
              <option value="expense">Sorties 💸</option>
            </select>

            <select
              value={filterCategory}
              onChange={e => {
                setFilterCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">Toutes catégories</option>
              {allCategories.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!filteredTransactions || filteredTransactions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📝</div>
            <p className="text-gray-500">Aucune transaction pour le moment</p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {filteredTransactions
                .slice()
                .reverse()
                .slice((currentPage - 1) * transactionsPerPage, currentPage * transactionsPerPage)
                .map(transaction => (
                  <div
                    key={transaction._id}
                    className={`border-l-4 ${transaction.type === 'income'
                      ? 'border-green-500 bg-green-50'
                      : 'border-red-500 bg-red-50'
                      } rounded-lg p-3 hover:shadow-md transition-all`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${transaction.type === 'income'
                              ? 'bg-green-200 text-green-800'
                              : 'bg-red-200 text-red-800'
                              }`}
                          >
                            {transaction.type === 'income' ? '💵' : '💸'}
                          </span>
                          <span className="text-sm font-semibold text-gray-800 truncate">
                            {transaction.category}
                          </span>
                          {transaction.type === 'expense' && transaction.spentBy && (
                            <span className="text-xs text-gray-500">
                              ({transaction.spentBy.name})
                            </span>
                          )}
                        </div>

                        {transaction.description && (
                          <p className="text-xs text-gray-600 mb-1 line-clamp-1">
                            {transaction.description}
                          </p>
                        )}

                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-gray-500">
                            {formatDate(transaction.date || transaction.createdAt)}
                          </span>
                          {transaction.attachments && transaction.attachments.length > 0 && (
                            <>
                              {transaction.attachments.map((att, idx) => {
                                const fileUrl = att.fileUrl.startsWith('/')
                                  ? `${API_BASE}${att.fileUrl}`
                                  : `${API_BASE}/${att.fileUrl}`;
                                return (
                                  <a
                                    key={idx}
                                    href={fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 bg-white px-2 py-0.5 rounded"
                                  >
                                    📎 {att.fileName}
                                  </a>
                                );
                              })}
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p
                            className={`text-lg font-bold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                              }`}
                          >
                            {transaction.type === 'income' ? '+' : '-'}
                            {formatCurrency(transaction.amount)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatCurrency(transaction.balance)}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditTransaction(transaction)}
                            className="px-1.5 py-1 bg-blue-100 text-blue-700 rounded text-xs hover:bg-blue-200 transition-colors"
                            title="Modifier"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => handleDeleteTransaction(transaction._id)}
                            className="px-1.5 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200 transition-colors"
                            title="Supprimer"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            {/* Pagination Controls */}
            {filteredTransactions && filteredTransactions.length > transactionsPerPage && (
              <div className="flex items-center justify-center gap-4 mt-8 pt-6 border-t">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg font-medium hover:bg-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  ← Précédent
                </button>
                <span className="text-gray-700 font-medium">
                  Page {currentPage} sur{' '}
                  {Math.ceil(filteredTransactions.length / transactionsPerPage)}
                </span>
                <button
                  onClick={() =>
                    setCurrentPage(prev =>
                      Math.min(
                        prev + 1,
                        Math.ceil(filteredTransactions.length / transactionsPerPage)
                      )
                    )
                  }
                  disabled={
                    currentPage === Math.ceil(filteredTransactions.length / transactionsPerPage)
                  }
                  className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg font-medium hover:bg-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Suivant →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal Ajouter Transaction */}
      {showAddTransaction && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
          onClick={(e) => e.target === e.currentTarget && setShowAddTransaction(false)}
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-8 my-8" onClick={e => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Nouvelle Transaction</h2>

            <form onSubmit={handleAddTransaction}>
              {/* Type de transaction */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Type de Transaction *
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setTransactionType('income')}
                    className={`px-6 py-4 rounded-xl font-semibold transition-all ${transactionType === 'income'
                      ? 'bg-green-600 text-white shadow-lg'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                  >
                    💵 Cash IN (Encaissement)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransactionType('expense')}
                    className={`px-6 py-4 rounded-xl font-semibold transition-all ${transactionType === 'expense'
                      ? 'bg-red-600 text-white shadow-lg'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                  >
                    💸 Cash OUT (Dépense)
                  </button>
                </div>
              </div>

              {/* Montant */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Montant (DZD) *
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="0"
                  min="0"
                  step="100"
                  required
                />
              </div>

              {/* Catégorie */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie *</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                >
                  <option value="">Sélectionner une catégorie</option>
                  {(transactionType === 'income' ? categories.income : categories.expense).map(
                    cat => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Description */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows="3"
                  placeholder="Détails additionnels..."
                />
              </div>

              {/* Qui a dépensé (pour expense) */}
              {transactionType === 'expense' && (
                <div className="mb-6 p-4 bg-gray-50 rounded-xl">
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Qui a effectué la dépense?
                  </label>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <select
                      value={spentByType}
                      onChange={e => setSpentByType(e.target.value)}
                      className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="architect">Architecte</option>
                      <option value="subcontractor">Sous-traitant</option>
                      <option value="supplier">Fournisseur</option>
                      <option value="other">Autre</option>
                    </select>
                    <input
                      type="text"
                      value={spentByName}
                      onChange={e => setSpentByName(e.target.value)}
                      placeholder={spentByType === 'architect' ? cashflow.architectName : 'Nom'}
                      className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}

              {/* Pièce jointe */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pièce Jointe (Facture, Bon, etc.)
                </label>
                <input
                  type="file"
                  onChange={e => setAttachment(e.target.files[0])}
                  accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Max 10MB - Formats: JPG, PNG, PDF, DOC, XLS
                </p>
              </div>

              {/* Boutons */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddTransaction(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-300 transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all"
                >
                  Ajouter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Export PDF */}
      {showExportModal && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowExportModal(false)}
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8" onClick={e => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              Exporter les Transactions en PDF
            </h2>

            <div className="space-y-6">
              {/* Type de transactions */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type de Transactions
                </label>
                <select
                  value={exportType}
                  onChange={e => setExportType(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">Toutes (Entrées + Sorties)</option>
                  <option value="income">Entrées uniquement</option>
                  <option value="expense">Sorties uniquement</option>
                </select>
              </div>

              {/* Mois */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mois (optionnel)
                </label>
                <select
                  value={exportMonth}
                  onChange={e => setExportMonth(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Tous les mois</option>
                  <option value="1">Janvier</option>
                  <option value="2">Février</option>
                  <option value="3">Mars</option>
                  <option value="4">Avril</option>
                  <option value="5">Mai</option>
                  <option value="6">Juin</option>
                  <option value="7">Juillet</option>
                  <option value="8">Août</option>
                  <option value="9">Septembre</option>
                  <option value="10">Octobre</option>
                  <option value="11">Novembre</option>
                  <option value="12">Décembre</option>
                </select>
              </div>

              {/* Année */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Année (optionnel)
                </label>
                <select
                  value={exportYear}
                  onChange={e => setExportYear(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Toutes les années</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                  <option value="2023">2023</option>
                  <option value="2022">2022</option>
                </select>
              </div>

              {/* Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  💡 Le PDF inclura toutes les transactions correspondant aux filtres sélectionnés.
                </p>
              </div>

              {/* Boutons */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowExportModal(false);
                    setExportType('all');
                    setExportMonth('');
                    setExportYear('');
                  }}
                  className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-300 transition-all"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleExportPDF}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-all"
                >
                  📄 Exporter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {editingTransaction && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setEditingTransaction(null)}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">Modifier Transaction</h2>
            </div>

            <div className="p-6 space-y-4">
              {/* Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <select
                  value={editingTransaction.type}
                  onChange={e =>
                    setEditingTransaction({ ...editingTransaction, type: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="income">Entrée (Cash IN)</option>
                  <option value="expense">Sortie (Cash OUT)</option>
                </select>
              </div>

              {/* Montant */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Montant (DA) *
                </label>
                <input
                  type="number"
                  value={editingTransaction.amount}
                  onChange={e =>
                    setEditingTransaction({ ...editingTransaction, amount: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                <input
                  type="date"
                  value={editingTransaction.date}
                  onChange={e =>
                    setEditingTransaction({ ...editingTransaction, date: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Catégorie */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie *</label>
                <select
                  value={editingTransaction.category}
                  onChange={e =>
                    setEditingTransaction({ ...editingTransaction, category: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  required
                >
                  <option value="">Sélectionner...</option>
                  {(editingTransaction.type === 'income'
                    ? categories.income
                    : categories.expense
                  ).map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={editingTransaction.description}
                  onChange={e =>
                    setEditingTransaction({ ...editingTransaction, description: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Dépensé par */}
              {editingTransaction.type === 'expense' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dépensé par
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={editingTransaction.spentByType}
                      onChange={e =>
                        setEditingTransaction({
                          ...editingTransaction,
                          spentByType: e.target.value,
                        })
                      }
                      className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="architect">Architecte</option>
                      <option value="client">Client</option>
                      <option value="other">Autre</option>
                    </select>
                    <input
                      type="text"
                      value={editingTransaction.spentByName}
                      onChange={e =>
                        setEditingTransaction({
                          ...editingTransaction,
                          spentByName: e.target.value,
                        })
                      }
                      placeholder="Nom"
                      className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}

              {/* Boutons */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setEditingTransaction(null)}
                  className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-300 transition-all"
                >
                  Annuler
                </button>
                <button
                  onClick={handleUpdateTransaction}
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-all"
                >
                  💾 Enregistrer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuivisChantierDetail;
