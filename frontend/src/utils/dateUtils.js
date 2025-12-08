/**
 * Date Utility Functions
 * Provides consistent date formatting across the application in dd/mm/yyyy format
 */

/**
 * Format a date as dd/mm/yyyy
 * @param {Date|string|number} date - Date to format
 * @returns {string} Formatted date string (dd/mm/yyyy)
 */
export const formatDate = date => {
  if (!date) return '—';

  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    return `${day}/${month}/${year}`;
  } catch (error) {
    console.error('Error formatting date:', error);
    return '—';
  }
};

/**
 * Format a date with time as dd/mm/yyyy HH:MM
 * @param {Date|string|number} date - Date to format
 * @returns {string} Formatted datetime string
 */
export const formatDateTime = date => {
  if (!date) return '—';

  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');

    return `${day}/${month}/${year} ${hours}:${minutes}`;
  } catch (error) {
    console.error('Error formatting datetime:', error);
    return '—';
  }
};

/**
 * Format a date in long format (e.g., "01 janvier 2025")
 * @param {Date|string|number} date - Date to format
 * @returns {string} Formatted date string in long format
 */
export const formatDateLong = date => {
  if (!date) return '—';

  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';

    const months = [
      'janvier',
      'février',
      'mars',
      'avril',
      'mai',
      'juin',
      'juillet',
      'août',
      'septembre',
      'octobre',
      'novembre',
      'décembre',
    ];

    const day = d.getDate();
    const month = months[d.getMonth()];
    const year = d.getFullYear();

    return `${day} ${month} ${year}`;
  } catch (error) {
    console.error('Error formatting date long:', error);
    return '—';
  }
};

/**
 * Parse a date string safely
 * @param {string} dateString - Date string to parse
 * @returns {Date|null} Parsed date or null if invalid
 */
export const parseDate = dateString => {
  if (!dateString) return null;

  try {
    const d = new Date(dateString);
    return isNaN(d.getTime()) ? null : d;
  } catch (error) {
    console.error('Error parsing date:', error);
    return null;
  }
};

/**
 * Format currency in Algerian Dinar
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
export const formatCurrency = amount => {
  if (amount === null || amount === undefined || isNaN(amount)) return '0 DA';
  return `${amount.toLocaleString('fr-FR')} DA`;
};

/**
 * Get month name in French
 * @param {number} monthIndex - Month index (0-11)
 * @returns {string} Month name
 */
export const getMonthName = monthIndex => {
  const months = [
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
  return months[monthIndex] || '';
};

/**
 * Get the current active payroll cycle for an architect
 * @param {Object} architect - Architect object with monthlySalary and salaryPaymentDay
 * @returns {Object|null} Object with start and end dates, or null if invalid
 */
export const getCurrentPayrollCycle = architect => {
  if (!architect?.monthlySalary || !architect?.salaryPaymentDay) {
    return null;
  }

  const today = new Date();
  const paymentDay = architect.salaryPaymentDay;

  let cycleStart = new Date(today.getFullYear(), today.getMonth(), paymentDay);
  // If we haven't reached the payment day yet, the cycle started last month
  if (today.getDate() < paymentDay) {
    cycleStart = new Date(today.getFullYear(), today.getMonth() - 1, paymentDay);
  }

  const cycleEnd = new Date(cycleStart);
  cycleEnd.setMonth(cycleEnd.getMonth() + 1);

  return { start: cycleStart, end: cycleEnd };
};

/**
 * Get the most recently completed payroll cycle
 * @param {Object} architect - Architect object
 * @returns {Object|null} Object with start and end dates
 */
export const getLastCompletedPayrollCycle = architect => {
  if (!architect?.monthlySalary || !architect?.salaryPaymentDay) {
    return null;
  }

  const today = new Date();
  const paymentDay = architect.salaryPaymentDay;

  let cycleEnd;
  // If we are past the payment day, the last cycle ended this month
  if (today.getDate() >= paymentDay) {
    cycleEnd = new Date(today.getFullYear(), today.getMonth(), paymentDay);
  } else {
    // Otherwise it ended last month
    cycleEnd = new Date(today.getFullYear(), today.getMonth() - 1, paymentDay);
  }

  const cycleStart = new Date(cycleEnd);
  cycleStart.setMonth(cycleStart.getMonth() - 1);

  return { start: cycleStart, end: cycleEnd };
};

/**
 * Get ALL unpaid completed payroll cycles since architect started
 * @param {Object} architect - Architect object with payments array
 * @returns {Array} Array of unpaid cycles with amountDue
 */
export const getAllUnpaidCycles = architect => {
  if (!architect?.monthlySalary || !architect?.salaryPaymentDay || !architect?.startDate) {
    return [];
  }

  const today = new Date();
  const paymentDay = architect.salaryPaymentDay;
  const startDate = new Date(architect.startDate);
  const payments = architect.payments || [];
  
  const unpaidCycles = [];

  // Find the first cycle that started after architect joined
  let cycleStart = new Date(startDate.getFullYear(), startDate.getMonth(), paymentDay);
  if (cycleStart < startDate) {
    // If payment day already passed in start month, first cycle starts next month
    cycleStart.setMonth(cycleStart.getMonth() + 1);
  }

  // Iterate through all completed cycles
  while (true) {
    const cycleEnd = new Date(cycleStart);
    cycleEnd.setMonth(cycleEnd.getMonth() + 1);

    // Stop if cycle hasn't ended yet
    if (cycleEnd > today) break;

    // Check if salary was paid for this cycle
    const salaryPaid = payments.some(
      p => p.type === 'salary' && 
           new Date(p.date) >= cycleStart && 
           new Date(p.date) < cycleEnd
    );

    if (!salaryPaid) {
      // Calculate advances in this cycle
      const advances = payments
        .filter(p => 
          p.type === 'advance' &&
          new Date(p.date) >= cycleStart &&
          new Date(p.date) < cycleEnd
        )
        .reduce((sum, p) => sum + (p.amount || 0), 0);

      const amountDue = Math.max(0, architect.monthlySalary - advances);

      if (amountDue > 0) {
        unpaidCycles.push({
          start: new Date(cycleStart),
          end: new Date(cycleEnd),
          amountDue
        });
      }
    }

    // Move to next cycle
    cycleStart.setMonth(cycleStart.getMonth() + 1);
  }

  return unpaidCycles;
};
