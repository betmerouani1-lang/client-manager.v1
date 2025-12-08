// src/utils/pdfExport.js
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateTime } from './dateUtils';

// Get company name from localStorage (set in DirectorDashboard settings)
const getCompanyName = () => {
  try {
    return localStorage.getItem('companyName') || 'BET.Merouani Manager';
  } catch {
    return 'BET.Merouani Manager';
  }
};

// Existing function: Export Payments
export function exportPaymentsToPDF(project, payments) {
  const doc = new jsPDF();
  const companyName = getCompanyName();
  
  // Header with company name
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(companyName, 14, 10);
  doc.text(`Généré le: ${formatDateTime(new Date())}`, 196, 10, { align: 'right' });
  
  // Title
  doc.setFontSize(16);
  doc.setTextColor(0);
  doc.text(`Historique des Paiements`, 14, 22);
  
  // Project info
  doc.setFontSize(12);
  doc.text(`Projet: ${project.name}`, 14, 32);
  doc.text(`Client: ${project.client || '—'}`, 14, 40);
  doc.text(`Coût Total: ${(project.totalCost || 0).toLocaleString()} DA`, 14, 48);
  doc.text(`Total Payé: ${payments.reduce((sum, p) => sum + (p.amount || 0), 0).toLocaleString()} DA`, 14, 56);
  doc.text(`Reste à Payer: ${(project.remainingBalance || 0).toLocaleString()} DA`, 14, 64);

  const rows = payments.map((p, i) => [
    i + 1,
    (p.amount || 0).toLocaleString() + ' DA',
    p.note || '',
    p.date ? formatDateTime(p.date) : '',
  ]);

  autoTable(doc, {
    head: [['#', 'Montant', 'Note', 'Date']],
    body: rows,
    startY: 72,
    theme: 'grid',
    headStyles: { fillColor: [41, 128, 185] },
    styles: { fontSize: 10 },
  });

  doc.save(`paiements_${project.name.replace(/\s+/g, '_')}.pdf`);
}

// ✅ FIXED: Export Architect Financial Report
export function exportArchitectReportToPDF(
  architects,
  architectStats,
  filename = 'architect-financial-report.pdf'
) {
  const doc = new jsPDF();

  // Header
  doc.setFontSize(18);
  doc.text('Architect Financial Performance Report', 14, 22);
  doc.setFontSize(11);
  doc.text(`Generated: ${formatDateTime(new Date())}`, 14, 30);
  doc.text('Confidential', 190, 30, { align: 'right' });

  // ✅ Safety check: prevent empty PDF
  if (architects.length === 0 || architectStats.length === 0) {
    doc.setFontSize(14);
    doc.text('No data available to export.', 14, 40);
    doc.save(filename);
    return;
  }

  // Prepare table data with robust name and ID handling
  const tableData = architects.map(a => {
    // ✅ Handle _id type mismatch (string vs ObjectId)
    const stat = architectStats.find(s => String(s._id) === String(a._id)) || {};

    // ✅ Handle missing firstName/lastName with fallback to 'name'
    const fullName =
      [a.firstName, a.lastName]
        .filter(part => part && typeof part === 'string' && part.trim())
        .join(' ') ||
      a.name || // legacy fallback
      'N/A';

    return [
      fullName,
      stat.totalProjects || 0,
      stat.ongoingProjects || 0,
      stat.completedProjects || 0,
      (stat.totalIncome || 0).toLocaleString(),
      (stat.totalRemaining || 0).toLocaleString(),
    ];
  });

  // Generate table
  autoTable(doc, {
    head: [['Architect', 'Projects', 'Ongoing', 'Completed', 'Income (DA)', 'Remaining (DA)']],
    body: tableData,
    startY: 40,
    theme: 'grid',
    headStyles: {
      fillColor: [41, 128, 185],
      fontSize: 11,
    },
    styles: {
      fontSize: 10,
      cellPadding: 5,
    },
    columnStyles: {
      0: { cellWidth: 45 }, // Architect name
      4: { halign: 'right' }, // Income
      5: { halign: 'right' }, // Remaining
    },
  });

  doc.save(filename);
}

// ✅ NEW: Export Project Summary Report
export function exportProjectSummaryToPDF(stats, filename = 'project-summary.pdf') {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text('Director Dashboard – Project Summary', 14, 22);
  doc.text(`Generated: ${formatDateTime(new Date())}`, 14, 30);
  doc.text('Confidential', 190, 30, { align: 'right' });

  const summaryData = [
    ['Total Projects', stats.totalProjects.toString()],
    ['Ongoing', stats.activeProjects.toString()],
    ['Completed', stats.completedProjects.toString()],
    ['Total Revenue', `${stats.totalRevenue?.toLocaleString() || 0} DA`],
    ['Outstanding', `${stats.totalOutstanding?.toLocaleString() || 0} DA`],
  ];

  autoTable(doc, {
    body: summaryData,
    startY: 40,
    theme: 'plain',
    styles: { fontSize: 12, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50 },
      1: { halign: 'right', cellWidth: 30 },
    },
  });

  doc.save(filename);
}
