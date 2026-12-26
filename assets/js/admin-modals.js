/**
 * SSC Students Study Circle - Admin Modals & Form Dialogs (v4.0)
 * Handles:
 * 1. Unified Add/Edit Student Modal (Zero prompts, strict 10-digit mobile validation, ISO dates)
 * 2. Delete Student Confirmation (Safeguards fee history)
 * 3. Month-Wise Fee Payment Modal (Supports Full Paid, Half/Partial installments, and Balance tracking)
 * 4. Official Printable Tuition Fee Receipt & WhatsApp Dispatch (+91 8919961354)
 * 5. Structured Add/Edit Book Modal
 * 6. Add/Edit Class Modal
 * 7. Review & 1-Click Enrollment Conversion to Active Student
 */

// Global state for active modals
let activeEditStudentId = null;
let activeEditBookId = null;
let activeEditClassId = null;
let activeReviewEnrollmentId = null;
let activePaymentTarget = { studentId: null, year: 2026, month: 1 };

function showGlobalToast(msg, isSuccess = true) {
  if (typeof window.showToast === 'function') {
    window.showToast(msg, isSuccess);
  }
}

window.sscIcon = function(name, cls = 'w-4 h-4') {
  const paths = {
    gradCap: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    clipboard: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    ledger: '<path d="M12 7v14"/><path d="M16 12h2"/><path d="M16 8h2"/><path d="M6 8h2"/><path d="M6 12h2"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    school: '<path d="M14 22v-4a2 2 0 1 0-4 0v4"/><path d="m18 10 3.447 1.724a1 1 0 0 1 .553.894V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.382a1 1 0 0 1 .553-.894L6 10"/><path d="M18 5v17"/><path d="m4 6 7.106-3.553a2 2 0 0 1 1.788 0L20 6"/><path d="M6 5v17"/><circle cx="12" cy="9" r="2"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    hourglass: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
    calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    rupee: '<path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.667 0 6.667-10 0-10"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v2"/><path d="M11 11v6"/><path d="M15 13v4"/><path d="M19 8v9"/><path d="M7 10l4-4 4 3 4-5"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    smartphone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>'
  };
  return `<svg class="${cls} shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`;
};

// ==========================================================================
// 1. UNIFIED ADD / EDIT STUDENT MODAL (No window.prompt anywhere)
// ==========================================================================
function openAddStudentModal() {
  activeEditStudentId = null;
  const modal = document.getElementById('admin-student-modal');
  const title = document.getElementById('admin-student-modal-title');
  const form = document.getElementById('admin-student-form');
  if (!modal || !form) return;

  title.textContent = 'Add New Student Record';
  form.reset();

  // Set default joining date to today in ISO format YYYY-MM-DD
  const todayISO = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('asm-joining-date');
  if (dateInput) dateInput.value = todayISO;

  const feeInput = document.getElementById('asm-fee');
  if (feeInput) feeInput.value = 1200;

  const advInput = document.getElementById('asm-advance');
  if (advInput) advInput.value = 0;

  const advDateInput = document.getElementById('asm-advance-date');
  if (advDateInput) advDateInput.value = todayISO;

  const statusInput = document.getElementById('asm-status');
  if (statusInput) statusInput.value = 'active';

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function openEditStudentModal(id) {
  const student = window.SSCStore ? window.SSCStore.getStudentById(id) : null;
  if (!student) return;

  activeEditStudentId = student.id;
  const modal = document.getElementById('admin-student-modal');
  const title = document.getElementById('admin-student-modal-title');
  if (!modal) return;

  title.textContent = `Edit Student: ${student.name}`;
  document.getElementById('asm-name').value = student.name;
  document.getElementById('asm-class').value = student.class;
  document.getElementById('asm-parent').value = student.parentName || student.fatherName || '';
  document.getElementById('asm-phone').value = student.phone || '';
  document.getElementById('asm-school').value = student.school || '';

  // ISO date preservation (never resets to dd-mm-yyyy)
  let isoDate = student.joiningDate;
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    isoDate = new Date().toISOString().split('T')[0];
  }
  document.getElementById('asm-joining-date').value = isoDate;
  document.getElementById('asm-fee').value = student.monthlyFee || 1200;
  document.getElementById('asm-advance').value = student.advanceAmount || 0;

  let advDate = student.advanceDate || student.advance_date;
  if (!advDate || !/^\d{4}-\d{2}-\d{2}$/.test(advDate)) {
    advDate = (student.feeHistory && student.feeHistory[0] ? student.feeHistory[0].date : null) || isoDate;
  }
  const advDateInput = document.getElementById('asm-advance-date');
  if (advDateInput) advDateInput.value = advDate;

  document.getElementById('asm-notes').value = student.notes || '';

  const statusInput = document.getElementById('asm-status');
  if (statusInput) {
    statusInput.value = (student.status === 'discontinued' || student.status === 'inactive') ? 'discontinued' : 'active';
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeAdminStudentModal() {
  const modal = document.getElementById('admin-student-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function handleSaveStudentForm(e) {
  e.preventDefault();
  const name = document.getElementById('asm-name').value.trim();
  const studentClass = document.getElementById('asm-class').value;
  const parentName = document.getElementById('asm-parent').value.trim();
  const rawPhone = document.getElementById('asm-phone').value.trim();
  const school = document.getElementById('asm-school').value.trim();
  const joiningDate = document.getElementById('asm-joining-date').value;
  const monthlyFee = Number(document.getElementById('asm-fee').value);
  const advanceAmount = Number(document.getElementById('asm-advance').value || 0);
  let advanceDate = document.getElementById('asm-advance-date')?.value;
  if (advanceAmount > 0) {
    if (!advanceDate || !/^\d{4}-\d{2}-\d{2}$/.test(advanceDate)) {
      advanceDate = joiningDate || new Date().toISOString().split('T')[0];
    }
  } else {
    advanceDate = null;
  }
  const notes = document.getElementById('asm-notes').value.trim();
  const status = document.getElementById('asm-status')?.value || 'active';

  // Strict 10-digit mobile validation: must start with 6, 7, 8, or 9
  const cleanPhone = rawPhone.replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    showGlobalToast('Invalid Phone: Please enter a valid 10-digit Indian mobile number (e.g. 9849012345).', false);
    document.getElementById('asm-phone').focus();
    return;
  }

  try {
    if (activeEditStudentId) {
      // Update existing student in central store
      window.SSCStore.updateStudent(activeEditStudentId, {
        name,
        class: studentClass,
        parentName,
        phone: cleanPhone,
        school,
        joiningDate,
        monthlyFee,
        advanceAmount,
        advanceDate,
        notes,
        status
      });
      showGlobalToast(`Student "${name}" updated successfully.`, true);
    } else {
      // Add new student to central store
      window.SSCStore.addStudent({
        name,
        class: studentClass,
        parentName,
        phone: cleanPhone,
        school,
        joiningDate,
        monthlyFee,
        advanceAmount,
        advanceDate,
        notes,
        status
      });
      showGlobalToast(`Student "${name}" enrolled successfully.`, true);
    }
    closeAdminStudentModal();
  } catch (err) {
    showGlobalToast(err.message, false);
  }
}

// ==========================================================================
// 2. DELETE STUDENT CONFIRMATION
// ==========================================================================
function confirmDeleteStudentPrompt(id, name) {
  const student = window.SSCStore ? window.SSCStore.getStudentById(id) : null;
  const feeCount = student?.feeHistory?.length || 0;

  const warningMsg = feeCount > 0
    ? `Move student "${name}" to Recycle Bin?\n\nNote: This student has ${feeCount} recorded fee transaction(s). Moving to Recycle Bin safely preserves all student details & fee history so you can restore or permanently delete anytime.`
    : `Move student "${name}" to Recycle Bin?\n\nYou can restore this student or delete permanently anytime from the Recycle Bin.`;

  if (confirm(warningMsg)) {
    window.SSCStore.deleteStudent(id);
    showGlobalToast(`Student "${name}" moved to Recycle Bin.`, true);
  }
}

// ==========================================================================
// ==========================================================================
// PAYMENT MODAL MONTH & YEAR HELPERS (Dynamic years, Custom year typing/selection)
// ==========================================================================
function populateApmYearSelect(selectedYear) {
  const yearSelect = document.getElementById('apm-year-select');
  if (!yearSelect) return;

  const getYearsFn = window.getAvailableLedgerYears || function() {
    const arr = [];
    for (let y = 2025; y <= 2035; y++) arr.push(y);
    return arr;
  };

  const availableYears = getYearsFn();
  const targetYear = Number(selectedYear || activePaymentTarget.year || 2026);
  if (!availableYears.includes(targetYear) && targetYear >= 2000 && targetYear <= 2100) {
    availableYears.push(targetYear);
    availableYears.sort((a, b) => a - b);
  }

  yearSelect.innerHTML = availableYears.map(y => `
    <option value="${y}" ${targetYear === y ? 'selected' : ''}>${y}</option>
  `).join('') + `
    <option value="__custom__" class="font-bold text-emerald-700 bg-emerald-50">+ Custom Year...</option>
  `;
  yearSelect.value = String(targetYear);
}
window.populateApmYearSelect = populateApmYearSelect;

window.handleApmMonthYearChange = function() {
  const monthSelect = document.getElementById('apm-month-select');
  const yearSelect = document.getElementById('apm-year-select');
  const monthInput = document.getElementById('apm-month');

  if (!monthSelect || !yearSelect) return;

  if (yearSelect.value === '__custom__') {
    promptApmCustomYear();
    return;
  }

  const newMonth = Number(monthSelect.value);
  const newYear = Number(yearSelect.value);

  activePaymentTarget.month = newMonth;
  activePaymentTarget.year = newYear;

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  if (monthInput) {
    monthInput.value = `${monthNames[newMonth - 1]} ${newYear}`;
  }

  updatePaymentModalDetails();
};

window.promptApmCustomYear = function() {
  const current = activePaymentTarget.year || window.currentLedgerYear || 2026;
  const input = prompt('Enter a 4-digit custom year for payment (e.g. 2036, 2040):', String(current + 1));
  const yearSelect = document.getElementById('apm-year-select');
  if (input === null) {
    if (yearSelect) yearSelect.value = String(activePaymentTarget.year);
    return;
  }

  const clean = input.trim();
  const yearNum = parseInt(clean, 10);
  if (!/^\d{4}$/.test(clean) || isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
    alert('Please enter a valid 4-digit year between 2000 and 2100 (e.g. 2036).');
    if (yearSelect) yearSelect.value = String(activePaymentTarget.year);
    return;
  }

  if (typeof window.saveCustomLedgerYear === 'function') {
    window.saveCustomLedgerYear(yearNum);
  }

  activePaymentTarget.year = yearNum;
  populateApmYearSelect(yearNum);

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthInput = document.getElementById('apm-month');
  if (monthInput) {
    monthInput.value = `${monthNames[activePaymentTarget.month - 1]} ${yearNum}`;
  }

  updatePaymentModalDetails();
  showGlobalToast(`Payment year updated to ${yearNum}.`, true);
};

window.handleApmMonthTextInput = function(val) {
  if (!val) return;
  const clean = val.trim();

  // Try finding a 4-digit year like 2036
  const yearMatch = clean.match(/\b(20\d{2})\b/);
  if (yearMatch) {
    const parsedYear = Number(yearMatch[1]);
    if (parsedYear >= 2000 && parsedYear <= 2100) {
      if (typeof window.saveCustomLedgerYear === 'function') {
        window.saveCustomLedgerYear(parsedYear);
      }
      activePaymentTarget.year = parsedYear;
      populateApmYearSelect(parsedYear);
    }
  }

  // Try finding month name
  const monthNamesLower = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const monthSelect = document.getElementById('apm-month-select');
  for (let i = 0; i < monthNamesLower.length; i++) {
    if (clean.toLowerCase().includes(monthNamesLower[i]) || clean.toLowerCase().includes(monthNamesLower[i].substring(0, 3))) {
      activePaymentTarget.month = i + 1;
      if (monthSelect) monthSelect.value = String(i + 1);
      break;
    }
  }

  updatePaymentModalDetails();
};


// 3. MONTH-WISE FEE PAYMENT MODAL (Supports Full & Half/Partial Payments)
// ==========================================================================
function openRecordPaymentModal(preselectedStudentId = null, year = 2026, month = null, customAmount = null) {
  const modal = document.getElementById('admin-payment-modal');
  const studentSelect = document.getElementById('apm-student-select');
  if (!modal || !studentSelect) return;

  const currentYear = year || (window.currentLedgerYear || 2026);
  const currentMonth = month || (window.currentLedgerMonth || (new Date().getMonth() + 1));

  activePaymentTarget = {
    studentId: preselectedStudentId ? Number(preselectedStudentId) : null,
    year: currentYear,
    month: currentMonth,
    paymentId: null,
    receiptNo: null,
    isEditing: false
  };

  studentSelect.disabled = false;
  const monthSelect = document.getElementById('apm-month-select');
  if (monthSelect) monthSelect.disabled = false;
  const yearSelect = document.getElementById('apm-year-select');
  if (yearSelect) yearSelect.disabled = false;

  const modalTitle = document.querySelector('#admin-payment-modal h3');
  if (modalTitle) modalTitle.textContent = 'Record Tuition Fee Payment';

  const modalSubtitle = document.querySelector('#admin-payment-modal p');
  if (modalSubtitle) modalSubtitle.textContent = 'Issues an official verified tuition fee receipt.';

  const submitBtn = document.querySelector('#admin-payment-form button[type="submit"]');
  if (submitBtn) submitBtn.textContent = 'Record Payment & Generate Receipt';

  const resetBtn = document.getElementById('apm-reset-btn');
  if (resetBtn) resetBtn.classList.add('hidden');

  const students = window.SSCStore ? window.SSCStore.getStudents().filter(s => s.status === 'active') : [];
  studentSelect.innerHTML = students.map(s => `
    <option value="${s.id}" ${activePaymentTarget.studentId === s.id ? 'selected' : ''}>
      ${s.name} (${s.class}) • Monthly: ₹${s.monthlyFee}
    </option>
  `).join('');

  if (!activePaymentTarget.studentId && students.length > 0) {
    activePaymentTarget.studentId = students[0].id;
  }

  // Set Month and Year dropdowns / labels
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthName = monthNames[currentMonth - 1];

  if (monthSelect) monthSelect.value = String(currentMonth);

  populateApmYearSelect(currentYear);

  const monthInput = document.getElementById('apm-month');
  if (monthInput) monthInput.value = `${monthName} ${currentYear}`;

  const dateInput = document.getElementById('apm-date');
  if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

  const modeSelect = document.getElementById('apm-mode');
  if (modeSelect) modeSelect.value = 'Cash';

  const notesInput = document.getElementById('apm-notes');
  if (notesInput) notesInput.value = '';

  // Calculate default amount to pay (remaining balance for this month)
  updatePaymentModalDetails(customAmount);

  // Bind change listener on student select to recalculate balance
  studentSelect.onchange = () => {
    activePaymentTarget.studentId = Number(studentSelect.value);
    updatePaymentModalDetails();
  };

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

// Open modal in Edit / Reset mode for Cleared or Partial month
function openEditPaymentModal(studentId, year = 2026, month = null) {
  const modal = document.getElementById('admin-payment-modal');
  const studentSelect = document.getElementById('apm-student-select');
  if (!modal || !studentSelect) return;

  const currentYear = year || (window.currentLedgerYear || 2026);
  const currentMonth = month || (window.currentLedgerMonth || (new Date().getMonth() + 1));
  const student = window.SSCStore ? window.SSCStore.getStudentById(Number(studentId)) : null;
  if (!student) return;

  const feeData = window.SSCStore.getStudentMonthFee(student.id, currentYear, currentMonth);
  const isMetaFn = window.SSCFeeMeta && typeof window.SSCFeeMeta.isMetaRecord === 'function'
    ? (rec) => window.SSCFeeMeta.isMetaRecord(rec)
    : (rec) => /^(META|WAIVE|ATT)-/.test(rec?.receiptNo || '');
  const payment = (student.feeHistory || []).find(p => p.year === currentYear && p.month === currentMonth && !isMetaFn(p))
    || (feeData && feeData.payments && feeData.payments[0])
    || null;

  activePaymentTarget = {
    studentId: student.id,
    year: currentYear,
    month: currentMonth,
    paymentId: payment ? payment.id : null,
    dbId: payment ? payment.dbId : null,
    receiptNo: payment ? payment.receiptNo : null,
    isEditing: true
  };

  // Populate and lock student select
  studentSelect.innerHTML = `<option value="${student.id}" selected>${student.name} (${student.class}) • Monthly: ₹${student.monthlyFee}</option>`;
  studentSelect.disabled = true;

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthName = monthNames[currentMonth - 1];

  const monthSelect = document.getElementById('apm-month-select');
  if (monthSelect) {
    monthSelect.value = String(currentMonth);
    monthSelect.disabled = true;
  }

  populateApmYearSelect(currentYear);
  const yearSelect = document.getElementById('apm-year-select');
  if (yearSelect) {
    yearSelect.value = String(currentYear);
    yearSelect.disabled = true;
  }

  const monthInput = document.getElementById('apm-month');
  if (monthInput) monthInput.value = `${monthName} ${currentYear}`;

  const amountInput = document.getElementById('apm-amount');
  if (amountInput) amountInput.value = payment ? payment.amount : (feeData ? feeData.paidAmount : student.monthlyFee);

  const dateInput = document.getElementById('apm-date');
  if (dateInput) dateInput.value = payment ? payment.date : new Date().toISOString().split('T')[0];

  const modeSelect = document.getElementById('apm-mode');
  if (modeSelect) modeSelect.value = payment ? (payment.mode || 'Cash') : 'Cash';

  const notesInput = document.getElementById('apm-notes');
  if (notesInput) {
    const raw = payment ? (payment.notes || '') : '';
    notesInput.value = window.SSCFeeMeta ? window.SSCFeeMeta.parseNotesMeta(raw).cleanNotes : raw;
  }

  const balanceNote = document.getElementById('apm-balance-note');
  if (balanceNote) {
    balanceNote.innerHTML = `
      <div class="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs space-y-1 mt-2">
        <div class="flex justify-between font-bold text-emerald-900">
          <span>Current Payment Status:</span>
          <span>${feeData ? feeData.status : 'Paid'}</span>
        </div>
        <div class="flex justify-between text-emerald-800">
          <span>Recorded Receipt No:</span>
          <strong class="font-mono">${payment?.receiptNo || '—'}</strong>
        </div>
        <div class="flex justify-between text-stone-600">
          <span>Monthly Tuition Rate:</span>
          <strong>₹${student.monthlyFee}</strong>
        </div>
      </div>
    `;
  }

  const modalTitle = document.querySelector('#admin-payment-modal h3');
  if (modalTitle) modalTitle.textContent = 'Edit Fee Payment / Reset Dues';

  const modalSubtitle = document.querySelector('#admin-payment-modal p');
  if (modalSubtitle) modalSubtitle.textContent = `Modify amount/mode or reset ${monthName} ${currentYear} dues back to Pending.`;

  const submitBtn = document.querySelector('#admin-payment-form button[type="submit"]');
  if (submitBtn) submitBtn.textContent = 'Update Payment';

  const resetBtn = document.getElementById('apm-reset-btn');
  if (resetBtn) resetBtn.classList.remove('hidden');

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}
window.openEditPaymentModal = openEditPaymentModal;

function handleResetPaymentToPending() {
  if (!activePaymentTarget || !activePaymentTarget.studentId) return;
  const student = window.SSCStore ? window.SSCStore.getStudentById(activePaymentTarget.studentId) : null;
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthName = monthNames[(activePaymentTarget.month || 1) - 1];

  const confirmMsg = `Reset Fee to Pending (Unpaid)?\n\nStudent: ${student ? student.name : 'Student'}\nMonth: ${monthName} ${activePaymentTarget.year}\n\nCaution: This will delete this month's payment record from the local ledger and Supabase cloud database, returning this month's status back to Pending.`;
  if (!confirm(confirmMsg)) return;

  try {
    window.SSCStore.resetStudentMonthFee(activePaymentTarget.studentId, activePaymentTarget.year, activePaymentTarget.month);
    closeRecordPaymentModal();
    showGlobalToast(`Reset ${monthName} fee to Pending for ${student ? student.name : 'Student'}. Record deleted from database.`, true);
    const container = document.getElementById('admin-tab-content-area');
    if (container && window.renderFeesManagementTab) {
      window.renderFeesManagementTab(container);
    }
  } catch (err) {
    showGlobalToast(err.message, false);
  }
}
window.handleResetPaymentToPending = handleResetPaymentToPending;

function updatePaymentModalDetails(forceAmount = null) {
  if (!activePaymentTarget.studentId) return;
  const feeData = window.SSCStore.getStudentMonthFee(activePaymentTarget.studentId, activePaymentTarget.year, activePaymentTarget.month);
  const amountInput = document.getElementById('apm-amount');
  const balanceNote = document.getElementById('apm-balance-note');

  if (feeData) {
    const suggested = forceAmount !== null ? forceAmount : (feeData.balance > 0 ? feeData.balance : feeData.monthlyFee);
    if (amountInput) amountInput.value = suggested;
    if (balanceNote) {
      balanceNote.innerHTML = `
        <div class="p-3 bg-[#FAF7F2] rounded-xl border border-[#ECE2D2] text-xs space-y-1 mt-2">
          <div class="flex justify-between"><span>Monthly Fee:</span><strong>₹${feeData.monthlyFee}</strong></div>
          <div class="flex justify-between"><span>Already Paid this Month:</span><strong class="text-emerald-700">₹${feeData.paidAmount}</strong></div>
          <div class="flex justify-between"><span>Remaining Balance:</span><strong class="text-red-700">₹${feeData.balance}</strong></div>
          <div class="flex justify-between"><span>Monthly Due Date:</span><span>${feeData.dueDateDisplay}</span></div>
        </div>
      `;
    }
  } else {
    const student = window.SSCStore.getStudentById(activePaymentTarget.studentId);
    if (amountInput && student) amountInput.value = student.monthlyFee;
    if (balanceNote) balanceNote.innerHTML = '';
  }
}

function closeRecordPaymentModal() {
  const modal = document.getElementById('admin-payment-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function handleSavePaymentForm(e) {
  e.preventDefault();
  const studentId = Number(document.getElementById('apm-student-select').value);
  const amount = Number(document.getElementById('apm-amount').value);
  const date = document.getElementById('apm-date').value;
  const mode = document.getElementById('apm-mode').value;
  const notes = document.getElementById('apm-notes')?.value || '';

  const yearSelect = document.getElementById('apm-year-select');
  const monthSelect = document.getElementById('apm-month-select');
  if (yearSelect && !isNaN(Number(yearSelect.value)) && yearSelect.value !== '__custom__') {
    activePaymentTarget.year = Number(yearSelect.value);
  }
  if (monthSelect && !isNaN(Number(monthSelect.value))) {
    activePaymentTarget.month = Number(monthSelect.value);
  }

  if (typeof window.saveCustomLedgerYear === 'function' && activePaymentTarget.year) {
    window.saveCustomLedgerYear(activePaymentTarget.year);
  }

  if (isNaN(amount) || amount <= 0) {
    showGlobalToast('Please enter a valid payment amount.', false);
    return;
  }

  try {
    if (activePaymentTarget.isEditing) {
      const targetIdentifier = activePaymentTarget.paymentId || activePaymentTarget.receiptNo;
      window.SSCStore.updateFeePayment(studentId, targetIdentifier, {
        amount,
        date,
        mode,
        notes,
        year: activePaymentTarget.year,
        month: activePaymentTarget.month
      });

      closeRecordPaymentModal();

      const student = window.SSCStore.getStudentById(studentId);
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const monthName = monthNames[activePaymentTarget.month - 1];

      showGlobalToast(`Updated fee payment for ${student.name} (${monthName} ${activePaymentTarget.year}).`, true);
      const container = document.getElementById('admin-tab-content-area');
      if (container && window.renderFeesManagementTab) {
        window.renderFeesManagementTab(container);
      }
      return;
    }

    const result = window.SSCStore.recordFeePayment(
      studentId,
      activePaymentTarget.year,
      activePaymentTarget.month,
      amount,
      date,
      mode,
      notes
    );

    closeRecordPaymentModal();

    const student = window.SSCStore.getStudentById(studentId);
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const monthName = monthNames[activePaymentTarget.month - 1];

    showGlobalToast(`Recorded ₹${amount} for ${student.name} (${result.monthStatus.status}). Receipt: ${result.receiptNo}`, true);

    // Refresh ledger table immediately
    const container = document.getElementById('admin-tab-content-area');
    if (container && window.renderFeesManagementTab) {
      window.renderFeesManagementTab(container);
    }

    // Offer instant receipt preview
    const studentDueDate = calculateStudentMonthlyDueDate(student, activePaymentTarget.year, activePaymentTarget.month);
    printReceiptPreview(
      result.receiptNo,
      student.name,
      student.class,
      `${monthName} ${activePaymentTarget.year}`,
      amount,
      date,
      mode,
      student.phone,
      studentDueDate,
      student.id
    );
  } catch (err) {
    showGlobalToast(err.message, false);
  }
}

// ==========================================================================
// 4. PRINTABLE TUITION FEE RECEIPT & WHATSAPP SHARING
// ==========================================================================

/**
 * Calculates a student's monthly due date for a specific tuition month (DD MMM YYYY)
 * using the day-of-month from student.joiningDate, clamped safely to month length.
 */
function calculateStudentMonthlyDueDate(student, year, month) {
  if (!student) return '10th of month';
  const joiningDate = student.joiningDate || student.joining_date || '2026-06-01';
  const parts = joiningDate.split('-');
  const jDay = parseInt(parts[2], 10) || 1;
  const numYear = Number(year) || new Date().getFullYear();
  const numMonth = Number(month) || (new Date().getMonth() + 1);
  const daysInMonth = new Date(numYear, numMonth, 0).getDate();
  const dueDay = Math.min(jDay, daysInMonth);
  const dueDateObj = new Date(numYear, numMonth - 1, dueDay);
  return dueDateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
window.calculateStudentMonthlyDueDate = calculateStudentMonthlyDueDate;

/**
 * Generates the clean HTML string for the Official Tuition Fee Receipt card.
 * Uses robust inline styles & Tailwind classes for razor-sharp rendering in both DOM and html2canvas.
 */
function generateReceiptCardHTML(data) {
  const {
    receiptNo = 'REC-202611-001',
    studentName = 'Student Name',
    studentClass = 'Class',
    month = 'November 2026',
    amount = 0,
    date = '',
    displayDate = '',
    dueDate = '',
    mode = 'Cash'
  } = data;

  const finalDisplayDate = displayDate || (typeof window.formatISODateDisplay === 'function' && date ? window.formatISODateDisplay(date) : (date || 'Today'));
  const finalDueDate = dueDate || '10th of month';

  return `
    <div class="border-2 border-brand-dark p-6 rounded-2xl bg-[#FAF7F2] text-brand-dark" id="printable-receipt-card" style="background-color: #FAF7F2; color: #261710; border: 2px solid #261710; border-radius: 16px; padding: 24px; box-sizing: border-box; width: 100%; max-width: 540px; margin: 0 auto;">
      <div class="flex items-center justify-between pb-4 border-b-2 border-brand-dark" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #261710; padding-bottom: 16px;">
        <div class="flex items-center gap-3" style="display: flex; align-items: center; gap: 12px;">
          <img src="assets/images/ssc_logo.png" class="w-12 h-12 object-contain" style="width: 48px; height: 48px; object-fit: contain;" alt="SSC Logo" crossorigin="anonymous">
          <div>
            <h3 class="font-serif font-black text-xl leading-none" style="font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: 20px; line-height: 1; margin: 0;">SSC Students Study Circle</h3>
            <p class="text-[10px] text-brand-muted tracking-widest uppercase mt-1 font-bold" style="font-size: 10px; color: #705E53; letter-spacing: 0.1em; text-transform: uppercase; margin-top: 4px; font-weight: 700;">Official Tuition Fee Receipt</p>
          </div>
        </div>
        <div class="text-right flex-shrink-0" style="text-align: right; flex-shrink: 0;">
          <span class="text-xs text-brand-muted block font-mono" style="font-size: 11px; color: #705E53; display: block; font-family: monospace;">Receipt No</span>
          <strong class="font-mono text-sm sm:text-base text-brand-dark tracking-wide whitespace-nowrap block" style="font-family: monospace; font-size: 14px; color: #261710; white-space: nowrap; font-weight: 700;">${receiptNo}</strong>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-x-4 gap-y-3.5 my-5 text-xs" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 16px; row-gap: 14px; margin: 20px 0; font-size: 12px;">
        <div><span class="text-brand-muted block mb-0.5" style="color: #705E53; display: block; margin-bottom: 2px;">Student Name:</span><strong class="text-sm font-serif text-brand-dark" style="font-size: 14px; font-family: 'Playfair Display', Georgia, serif; color: #261710; font-weight: 700;">${studentName}</strong></div>
        <div><span class="text-brand-muted block mb-0.5" style="color: #705E53; display: block; margin-bottom: 2px;">Class / Grade:</span><strong class="text-sm text-brand-dark" style="font-size: 14px; color: #261710; font-weight: 700;">${studentClass}</strong></div>
        <div><span class="text-brand-muted block mb-0.5" style="color: #705E53; display: block; margin-bottom: 2px;">Tuition Month:</span><strong class="text-sm font-semibold text-brand-dark" style="font-size: 14px; color: #261710; font-weight: 700;">${month}</strong></div>
        <div><span class="text-brand-muted block mb-0.5" style="color: #705E53; display: block; margin-bottom: 2px;">Payment Status:</span><span class="inline-block text-emerald-800 font-bold bg-emerald-100 px-2.5 py-0.5 rounded-full text-[10px] tracking-wide" style="display: inline-block; color: #065F46; background-color: #D1FAE5; padding: 2px 10px; border-radius: 9999px; font-size: 10px; font-weight: 700;">VERIFIED PAID</span></div>
        <div><span class="text-brand-muted block mb-0.5" style="color: #705E53; display: block; margin-bottom: 2px;">Monthly Due Date:</span><strong class="text-sm text-brand-dark" style="font-size: 14px; color: #261710; font-weight: 700;">${finalDueDate}</strong></div>
        <div><span class="text-brand-muted block mb-0.5" style="color: #705E53; display: block; margin-bottom: 2px;">Date of Payment:</span><strong class="text-sm text-brand-dark" style="font-size: 14px; color: #261710; font-weight: 700;">${finalDisplayDate}</strong></div>
        <div><span class="text-brand-muted block mb-0.5" style="color: #705E53; display: block; margin-bottom: 2px;">Payment Mode:</span><strong class="text-sm font-mono text-brand-dark" style="font-size: 14px; font-family: monospace; color: #261710; font-weight: 700;">${mode}</strong></div>
        <div><span class="text-brand-muted block mb-0.5" style="color: #705E53; display: block; margin-bottom: 2px;">Receipt Type:</span><span class="text-xs text-brand-muted font-mono" style="font-size: 12px; color: #705E53; font-family: monospace;">Official Fee Receipt</span></div>
      </div>

      <div class="p-4 bg-white rounded-xl border border-[#E8DEC8] flex items-center justify-between my-4" style="background-color: #ffffff; border: 1px solid #E8DEC8; border-radius: 12px; padding: 16px; display: flex; justify-content: space-between; align-items: center; margin: 16px 0;">
        <span class="text-xs font-bold uppercase tracking-wider text-brand-muted" style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #705E53;">Amount Received</span>
        <span class="text-2xl font-serif font-black text-brand-dark" style="font-size: 24px; font-family: 'Playfair Display', Georgia, serif; font-weight: 900; color: #261710;">₹${amount}</span>
      </div>

      <div class="mt-5 pt-3 border-t border-[#E8DEC8] flex items-center justify-between text-[11px] text-brand-muted" style="margin-top: 20px; padding-top: 12px; border-top: 1px solid #E8DEC8; display: flex; justify-content: space-between; font-size: 11px; color: #705E53;">
        <span>Helpline: +91 8919961354</span>
        <span style="font-weight: 600;">[ SSC Study Circle Authorized ]</span>
      </div>
    </div>
  `;
}
window.generateReceiptCardHTML = generateReceiptCardHTML;

/**
 * Shared HTML-to-PNG (scale: 2) image rendering helper using html2canvas.
 */
async function renderHtmlToPngBlob(htmlString, cardSelector, widthPx = 540, backgroundColor = '#FAF7F2') {
  if (typeof html2canvas !== 'function') {
    throw new Error('html2canvas library is not loaded');
  }

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = `${widthPx}px`;
  container.style.backgroundColor = backgroundColor;
  container.style.zIndex = '-9999';
  container.innerHTML = htmlString;

  document.body.appendChild(container);
  const cardElement = (cardSelector ? container.querySelector(cardSelector) : null) || container;

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {});
    }

    const imgs = Array.from(cardElement.querySelectorAll('img'));
    await Promise.all(imgs.map(img => {
      if (img.complete) return Promise.resolve();
      if (img.decode) return img.decode().catch(() => {});
      return new Promise(resolve => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    }));

    const canvas = await html2canvas(cardElement, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor,
      logging: false
    });

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(b => {
        if (b) resolve(b);
        else reject(new Error('Failed to generate PNG image blob'));
      }, 'image/png', 1.0);
    });

    return blob;
  } finally {
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
  }
}
window.renderHtmlToPngBlob = renderHtmlToPngBlob;

/**
 * Shared Smart Mobile & Desktop WhatsApp PNG Sharing Workflow:
 * - Mobile (navigator.canShare): 1-tap native share sheet with PNG file attached
 * - Desktop: Copies PNG directly to clipboard (fallback download) + opens wa.me/91<phone>
 */
async function sharePngBlobOnWhatsApp(options) {
  const {
    blob,
    filename,
    title = 'SSC Official Document',
    text = '',
    phone = '',
    copiedMessage = 'Image copied! Press Ctrl+V in the WhatsApp chat that just opened.',
    savedMessage = 'Image saved! Attach it in the WhatsApp chat opening now.'
  } = options;

  const cleanFile = new File([blob], filename, { type: 'image/png' });
  // Only trigger native OS share sheet on mobile browsers where WhatsApp is in the share sheet;
  // on Desktop PC (Windows/macOS/Linux), always copy PNG to clipboard and open WhatsApp chat directly.
  const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  const canShareFiles = (
    isMobileDevice &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [cleanFile] })
  );

  if (canShareFiles && typeof navigator.share === 'function') {
    try {
      await navigator.share({ files: [cleanFile], title, text });
      showGlobalToast('Shared image successfully!', true);
      return { sharedVia: 'native' };
    } catch (err) {
      if (err.name === 'AbortError') {
        return { sharedVia: 'cancelled' };
      }
      console.warn('Native share failed, falling back to desktop clipboard flow:', err);
    }
  }

  let copiedToClipboard = false;
  if (navigator.clipboard && typeof window.ClipboardItem === 'function') {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      copiedToClipboard = true;
    } catch (clipErr) {
      console.warn('Clipboard write failed, downloading image as fallback:', clipErr);
    }
  }

  let cleanPhone = String(phone || '').replace(/\D/g, '');
  if (cleanPhone.length === 12 && cleanPhone.startsWith('91')) cleanPhone = cleanPhone.slice(2);
  const isValidPhone = /^[6-9]\d{9}$/.test(cleanPhone);

  if (!copiedToClipboard) {
    downloadReceiptBlob(blob, filename);
    showGlobalToast(
      isValidPhone ? savedMessage : 'Image saved! Parent mobile missing — select contact in WhatsApp Web.',
      true
    );
  } else {
    showGlobalToast(
      isValidPhone ? copiedMessage : 'Image copied! Parent phone missing — select contact & press Ctrl+V in WhatsApp Web.',
      true
    );
  }

  const waUrl = isValidPhone ? `https://wa.me/91${cleanPhone}` : 'https://web.whatsapp.com';
  window.open(waUrl, '_blank');
  return { sharedVia: copiedToClipboard ? 'clipboard' : 'download', waUrl };
}
window.sharePngBlobOnWhatsApp = sharePngBlobOnWhatsApp;

/**
 * Render high-resolution receipt PNG Blob (scale: 2) using html2canvas
 */
async function generateReceiptImageBlob(receiptData) {
  return renderHtmlToPngBlob(
    generateReceiptCardHTML(receiptData),
    '#printable-receipt-card',
    540,
    '#FAF7F2'
  );
}
window.generateReceiptImageBlob = generateReceiptImageBlob;

/**
 * Triggers instant browser download of a given receipt/notice blob
 */
function downloadReceiptBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}
window.downloadReceiptBlob = downloadReceiptBlob;

/**
 * Smart Mobile & Desktop WhatsApp Receipt Image Sharing Flow
 */
async function shareReceiptImageOnWhatsApp(receiptData) {
  const studentName = receiptData.studentName || 'Student';
  const receiptNo = receiptData.receiptNo || 'REC-' + Date.now();
  let phone = (receiptData.phone || '').replace(/\D/g, '');
  if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);
  const filename = `SSC-Receipt-${receiptNo}.png`;

  showGlobalToast('Generating high-resolution receipt image...', true);

  try {
    const blob = await generateReceiptImageBlob(receiptData);
    await sharePngBlobOnWhatsApp({
      blob,
      filename,
      title: 'SSC Tuition Fee Receipt',
      text: `Official Fee Receipt for ${studentName} - Students Study Circle`,
      phone,
      copiedMessage: 'Receipt image copied! Press Ctrl+V in the WhatsApp chat that just opened.',
      savedMessage: 'Receipt image saved! Attach it in the WhatsApp chat opening now.'
    });
  } catch (err) {
    console.error('Failed to generate/share receipt:', err);
    showGlobalToast(`Receipt Error: ${err.message || 'Could not generate image'}`, false);

    // Fallback: open WhatsApp with standard text receipt
    if (/^[6-9]\d{9}$/.test(phone)) {
      const waReceiptUrl = window.SSCStore && typeof window.SSCStore.getWhatsAppReceiptUrl === 'function'
        ? window.SSCStore.getWhatsAppReceiptUrl(receiptNo, studentName, receiptData.studentClass || '', receiptData.month || '', receiptData.amount || 0, receiptData.displayDate || receiptData.date || '', receiptData.mode || 'Cash', phone)
        : `https://wa.me/91${phone}`;
      window.open(waReceiptUrl, '_blank');
    }
  }
}
window.shareReceiptImageOnWhatsApp = shareReceiptImageOnWhatsApp;

function shareCurrentReceiptImage() {
  if (!window.currentActiveReceiptData) {
    showGlobalToast('No active receipt found to share.', false);
    return Promise.resolve();
  }
  return shareReceiptImageOnWhatsApp(window.currentActiveReceiptData);
}
window.shareCurrentReceiptImage = shareCurrentReceiptImage;

async function downloadCurrentReceiptImage() {
  if (!window.currentActiveReceiptData) {
    showGlobalToast('No active receipt found to download.', false);
    return;
  }
  try {
    showGlobalToast('Rendering receipt image...', true);
    const blob = await generateReceiptImageBlob(window.currentActiveReceiptData);
    const filename = `SSC-Receipt-${window.currentActiveReceiptData.receiptNo || 'Fee'}.png`;
    downloadReceiptBlob(blob, filename);
    showGlobalToast('Receipt downloaded successfully!', true);
  } catch (err) {
    showGlobalToast(`Download failed: ${err.message}`, false);
  }
}
window.downloadCurrentReceiptImage = downloadCurrentReceiptImage;

function printReceiptPreview(receiptNo, studentName, studentClass, month, amount, date, mode, phone = '', dueDate = '', studentId = null) {
  const modal = document.getElementById('admin-receipt-modal');
  const content = document.getElementById('admin-receipt-content');
  if (!modal || !content) return;

  const displayDate = typeof window.formatISODateDisplay === 'function' ? window.formatISODateDisplay(date) : date;

  // Resolve Monthly Due Date if not explicitly passed
  let resolvedDueDate = dueDate;
  if (!resolvedDueDate) {
    let student = null;
    if (studentId && window.SSCStore) {
      student = window.SSCStore.getStudentById(Number(studentId));
    }
    if (!student && window.SSCStore) {
      const allStudents = window.SSCStore.getStudents ? window.SSCStore.getStudents() : [];
      student = allStudents.find(s => s.name === studentName || (phone && s.phone && s.phone.replace(/\D/g, '').endsWith(phone.replace(/\D/g, '').slice(-10))));
    }
    let y = 2026;
    let m = 11;
    if (typeof month === 'string') {
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const parts = month.trim().split(/\s+/);
      if (parts.length >= 2) {
        const foundIdx = monthNames.findIndex(name => name.toLowerCase().startsWith(parts[0].toLowerCase()));
        if (foundIdx !== -1) m = foundIdx + 1;
        const parsedY = parseInt(parts[1], 10);
        if (!isNaN(parsedY)) y = parsedY;
      }
    }
    resolvedDueDate = calculateStudentMonthlyDueDate(student, y, m);
  }

  // Save active receipt data for action handlers
  window.currentActiveReceiptData = {
    receiptNo,
    studentName,
    studentClass,
    month,
    amount,
    date,
    displayDate,
    mode,
    phone,
    dueDate: resolvedDueDate,
    studentId
  };

  const receiptCardHtml = generateReceiptCardHTML(window.currentActiveReceiptData);
  const waReceiptUrl = window.SSCStore && typeof window.SSCStore.getWhatsAppReceiptUrl === 'function'
    ? window.SSCStore.getWhatsAppReceiptUrl(receiptNo, studentName, studentClass, month, amount, displayDate, mode, phone)
    : `https://wa.me/91${(phone || '').replace(/\D/g, '').slice(-10)}`;

  content.innerHTML = `
    ${receiptCardHtml}

    <!-- WhatsApp & Download Action Buttons inside Receipt Modal -->
    <div class="mt-4 flex flex-wrap items-center justify-between gap-2.5">
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" id="btn-share-receipt-wa" onclick="shareCurrentReceiptImage()" 
           class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer">
          ${window.sscIcon('smartphone', 'w-4 h-4')}
          <span>Share Image on WhatsApp</span>
        </button>
        <button type="button" id="btn-download-receipt-png" onclick="downloadCurrentReceiptImage()" 
           class="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-brand-dark font-semibold text-xs flex items-center gap-1.5 transition border border-stone-200 cursor-pointer">
          ${window.sscIcon('download', 'w-4 h-4 text-[#5C3D2E]')}
          <span>Save PNG</span>
        </button>
      </div>
      <a href="${waReceiptUrl}" target="_blank" rel="noopener noreferrer" class="text-[11px] text-brand-muted hover:text-emerald-700 underline font-mono">
        Text link fallback
      </a>
    </div>
  `;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeReceiptModal() {
  const modal = document.getElementById('admin-receipt-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

// Dedicated single-page isolated A4 receipt printing
function printOfficialReceipt() {
  const receiptCard = document.getElementById('printable-receipt-card');
  if (!receiptCard) {
    window.print();
    return;
  }

  // Create or reuse hidden iframe for isolated single-page printing
  let iframe = document.getElementById('receipt-print-frame');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'receipt-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);
  }

  const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Official Tuition Fee Receipt - Students Study Circle</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800;900&family=Playfair+Display:ital,wght@0,600;0,700;0,900;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      color: #261710;
      height: auto;
      overflow: hidden;
    }
    .print-wrapper {
      width: 100%;
      max-width: 620px;
      margin: 15px auto;
      page-break-inside: avoid !important;
      page-break-after: avoid !important;
      page-break-before: avoid !important;
      max-height: 95vh;
      overflow: hidden;
    }
    #printable-receipt-card {
      border: 2px solid #261710 !important;
      border-radius: 16px !important;
      padding: 24px !important;
      background: #FAF7F2 !important;
      color: #261710 !important;
      box-shadow: none !important;
    }
    .border-2 { border-width: 2px; }
    .border-brand-dark { border-color: #261710; }
    .p-6 { padding: 24px; }
    .rounded-2xl { border-radius: 16px; }
    .bg-\\[\\#FAF7F2\\] { background-color: #FAF7F2 !important; }
    .text-brand-dark { color: #261710 !important; }
    .flex { display: flex; }
    .items-center { align-items: center; }
    .justify-between { justify-content: space-between; }
    .pb-4 { padding-bottom: 16px; }
    .border-b-2 { border-bottom: 2px solid #261710; }
    .border-b { border-bottom: 1px solid #ECE2D2; }
    .gap-3 { gap: 12px; }
    .w-12 { width: 48px; }
    .h-12 { height: 48px; }
    .object-contain { object-fit: contain; }
    .font-serif { font-family: 'Playfair Display', Georgia, serif; }
    .font-black { font-weight: 900; }
    .text-xl { font-size: 20px; }
    .leading-none { line-height: 1; }
    .text-\\[10px\\] { font-size: 10px; }
    .text-brand-muted { color: #705E53 !important; }
    .tracking-widest { letter-spacing: 0.1em; }
    .uppercase { text-transform: uppercase; }
    .mt-0\\.5 { margin-top: 2px; }
    .mt-1 { margin-top: 4px; }
    .font-bold { font-weight: 700; }
    .font-semibold { font-weight: 600; }
    .text-right { text-align: right; }
    .text-xs { font-size: 12px; }
    .block { display: block; }
    .inline-block { display: inline-block; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .text-sm { font-size: 14px; }
    .grid { display: grid; }
    .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .gap-4 { gap: 16px; }
    .gap-x-4 { column-gap: 16px; }
    .gap-y-3\\.5 { row-gap: 14px; }
    .my-5 { margin-top: 20px; margin-bottom: 20px; }
    .my-6 { margin-top: 24px; margin-bottom: 24px; }
    .p-4 { padding: 16px; }
    .bg-white { background-color: #ffffff !important; }
    .rounded-xl { border-radius: 12px; }
    .border { border: 1px solid #E8DEC8; }
    .my-4 { margin-top: 16px; margin-bottom: 16px; }
    .tracking-wider { letter-spacing: 0.05em; }
    .text-2xl { font-size: 24px; }
    .mt-5 { margin-top: 20px; }
    .mt-6 { margin-top: 24px; }
    .pt-3 { padding-top: 12px; }
    .pt-4 { padding-top: 16px; }
    .border-t { border-top: 1px solid #E8DEC8; }
    .text-\\[11px\\] { font-size: 11px; }
    .text-emerald-800 { color: #065f46 !important; }
    .bg-emerald-100 { background-color: #d1fae5 !important; }
    .px-2 { padding-left: 8px; padding-right: 8px; }
    .px-2\\.5 { padding-left: 10px; padding-right: 10px; }
    .py-0\\.5 { padding-top: 2px; padding-bottom: 2px; }
    .rounded-full { border-radius: 9999px; }
    .whitespace-nowrap { white-space: nowrap; }
    .flex-shrink-0 { flex-shrink: 0; }
  </style>
</head>
<body>
  <div class="print-wrapper">
    ${receiptCard.outerHTML}
  </div>
</body>
</html>`);
  iframeDoc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.warn('Iframe print error, falling back to window.print():', e);
      window.print();
    }
  }, 250);
}
window.printOfficialReceipt = printOfficialReceipt;

// ==========================================================================
// 5. STRUCTURED ADD / EDIT BOOK MODAL
// ==========================================================================
function openAddBookModal() {
  activeEditBookId = null;
  const modal = document.getElementById('admin-book-modal');
  const title = document.getElementById('admin-book-modal-title');
  const form = document.getElementById('admin-book-form');
  if (!modal || !form) return;

  title.textContent = 'Add Book / Study Material';
  form.reset();
  document.getElementById('abm-price').value = 250;
  document.getElementById('abm-stock-status').value = 'in_stock';
  document.getElementById('abm-category').value = 'Physical Book';

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function openEditBookModal(id) {
  const book = window.SSCStore ? window.SSCStore.getBookById(id) : null;
  if (!book) return;

  activeEditBookId = id;
  const modal = document.getElementById('admin-book-modal');
  const title = document.getElementById('admin-book-modal-title');
  if (!modal) return;

  title.textContent = `Edit Book: ${book.title}`;
  document.getElementById('abm-title').value = book.title;
  document.getElementById('abm-class').value = book.class;
  document.getElementById('abm-category').value = book.category || 'Physical Book';
  document.getElementById('abm-subject').value = book.subject || '';
  document.getElementById('abm-price').value = book.price || 0;
  document.getElementById('abm-description').value = book.description || '';
  document.getElementById('abm-stock-status').value = book.isAvailable ? 'in_stock' : 'out_of_stock';
  document.getElementById('abm-download').value = book.downloadUrl || '';

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeAdminBookModal() {
  const modal = document.getElementById('admin-book-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function handleSaveBookForm(e) {
  e.preventDefault();
  const title = document.getElementById('abm-title').value.trim();
  const bookClass = document.getElementById('abm-class').value;
  const category = document.getElementById('abm-category').value;
  const subject = document.getElementById('abm-subject').value.trim();
  const price = Number(document.getElementById('abm-price').value);
  const description = document.getElementById('abm-description').value.trim();
  const isAvailable = document.getElementById('abm-stock-status').value === 'in_stock';
  const downloadUrl = document.getElementById('abm-download').value.trim();
  const isFree = category === 'Study Guide' && price === 0;

  if (activeEditBookId) {
    window.SSCStore.updateBook(activeEditBookId, {
      title,
      class: bookClass,
      category,
      subject,
      price: isFree ? 0 : price,
      description,
      isAvailable,
      isFree,
      downloadUrl: isFree ? downloadUrl : null
    });
    showGlobalToast(`Book "${title}" updated.`, true);
  } else {
    window.SSCStore.addBook({
      title,
      class: bookClass,
      category,
      subject,
      price: isFree ? 0 : price,
      description,
      isAvailable,
      isFree,
      downloadUrl: isFree ? downloadUrl : null
    });
    showGlobalToast(`Book "${title}" added to catalog.`, true);
  }

  closeAdminBookModal();
}

function confirmDeleteBook(id, title) {
  if (confirm(`Are you sure you want to delete book "${title}" from the catalog?`)) {
    window.SSCStore.deleteBook(id);
    showGlobalToast(`Book "${title}" removed.`, false);
  }
}

// ==========================================================================
// 6. ADD / EDIT CLASS MODAL
// ==========================================================================
function openAddClassModal() {
  activeEditClassId = null;
  const modal = document.getElementById('admin-class-modal');
  const title = document.getElementById('admin-class-modal-title');
  const form = document.getElementById('admin-class-form');
  if (!modal || !form) return;

  title.textContent = 'Add Tuition Program / Grade';
  form.reset();
  document.getElementById('acm-timings').value = '5:00 PM – 7:30 PM Regular';
  document.getElementById('acm-fee').value = 1200;
  document.getElementById('acm-capacity').value = 12;
  document.getElementById('acm-active').checked = true;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function openEditClassModal(id) {
  const c = window.SSCStore ? window.SSCStore.getClassById(id) : null;
  if (!c) return;

  activeEditClassId = id;
  const modal = document.getElementById('admin-class-modal');
  const title = document.getElementById('admin-class-modal-title');
  if (!modal) return;

  title.textContent = `Edit Class: ${c.name}`;
  document.getElementById('acm-name').value = c.name;
  document.getElementById('acm-grade').value = c.gradeCode;
  document.getElementById('acm-tag').value = c.tag || 'Academic Program';
  document.getElementById('acm-timings').value = c.batchTimings || '5:00 PM – 7:30 PM Regular';
  document.getElementById('acm-fee').value = c.monthlyFee || 1200;
  document.getElementById('acm-capacity').value = c.maxStudents || 12;
  document.getElementById('acm-subjects').value = c.subjects || '';
  document.getElementById('acm-active').checked = c.isActive !== false;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeAdminClassModal() {
  const modal = document.getElementById('admin-class-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function handleSaveClassForm(e) {
  e.preventDefault();
  const name = document.getElementById('acm-name').value.trim();
  const gradeCode = document.getElementById('acm-grade').value.trim();
  const tag = document.getElementById('acm-tag').value.trim();
  const batchTimings = document.getElementById('acm-timings').value.trim();
  const monthlyFee = Number(document.getElementById('acm-fee').value);
  const maxStudents = Number(document.getElementById('acm-capacity').value);
  const subjects = document.getElementById('acm-subjects').value.trim();
  const isActive = document.getElementById('acm-active').checked;

  if (isNaN(monthlyFee) || monthlyFee < 100) {
    showGlobalToast('Monthly Tuition Fee must be at least ₹100.', false);
    document.getElementById('acm-fee').focus();
    return;
  }

  if (activeEditClassId) {
    window.SSCStore.updateClass(activeEditClassId, {
      name,
      gradeCode,
      tag,
      batchTimings,
      monthlyFee,
      maxStudents,
      subjects,
      isActive
    });
    showGlobalToast(`Class "${name}" updated.`, true);
  } else {
    window.SSCStore.addClass({
      name,
      gradeCode,
      tag,
      batchTimings,
      monthlyFee,
      maxStudents,
      subjects,
      isActive
    });
    showGlobalToast(`Class "${name}" created.`, true);
  }

  closeAdminClassModal();
}

function confirmDeleteClass(id, name) {
  if (confirm(`Are you sure you want to delete class "${name}"?`)) {
    const res = window.SSCStore.deleteClass(id);
    if (res.success) {
      showGlobalToast(res.message, true);
    } else {
      alert(res.message);
    }
  }
}

// ==========================================================================
// 7. REVIEW ENROLLMENT & 1-CLICK CONVERSION TO STUDENT
// ==========================================================================
function reviewEnrollmentModal(requestId) {
  const enrollments = window.SSCStore ? window.SSCStore.getEnrollments() : [];
  const enr = enrollments.find(e => e.requestId === requestId);
  if (!enr) return;

  activeReviewEnrollmentId = enr.requestId;
  const modal = document.getElementById('admin-enrollment-review-modal');
  const details = document.getElementById('aer-details');
  if (!modal || !details) return;

  details.innerHTML = `
    <div class="space-y-4 text-xs text-brand-dark">
      <div class="p-3 bg-[#FAF7F2] rounded-xl flex items-center justify-between border border-[#EADBCC]">
        <span class="font-mono font-bold">${enr.requestId}</span>
        <span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
          enr.status === 'pending' ? 'bg-amber-100 text-amber-800' :
          enr.status === 'contacted' ? 'bg-blue-100 text-blue-800' :
          enr.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
        }">${enr.status.toUpperCase()}</span>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div><span class="text-brand-muted block">Student Name:</span><strong class="text-sm font-bold">${enr.studentName}</strong></div>
        <div><span class="text-brand-muted block">Requested Class:</span><strong class="text-sm font-bold">${enr.requestedClass}</strong></div>
        <div><span class="text-brand-muted block">Parent Name:</span><strong>${enr.parentName || 'Parent'}</strong></div>
        <div><span class="text-brand-muted block">Phone Number:</span><strong class="font-mono">${enr.phone}</strong></div>
        <div><span class="text-brand-muted block">School:</span><span>${enr.schoolName || '—'}</span></div>
        <div><span class="text-brand-muted block">Board:</span><span>${enr.board || 'State Board'}</span></div>
      </div>

      <div>
        <span class="text-brand-muted block mb-1">Parent Notes:</span>
        <div class="p-3 bg-stone-50 rounded-xl text-brand-muted border border-stone-200">
          ${enr.additionalNotes || 'No specific notes provided.'}
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-brand-dark mb-1">Coordinator Notes</label>
        <textarea id="aer-notes" class="w-full p-2.5 rounded-xl border border-[#DED4C7] bg-[#FAF8F5] text-xs focus:bg-white" rows="2" placeholder="Add contact notes or orientation schedule...">${enr.coordinatorNotes || ''}</textarea>
      </div>
    </div>
  `;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeEnrollmentReviewModal() {
  const modal = document.getElementById('admin-enrollment-review-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function markEnrollmentContacted() {
  if (!activeReviewEnrollmentId) return;
  const notes = document.getElementById('aer-notes')?.value;
  window.SSCStore.updateEnrollmentStatus(activeReviewEnrollmentId, 'contacted', notes);
  showGlobalToast('Application status updated to Contacted.', true);
  closeEnrollmentReviewModal();
}

function approveEnrollmentAndConvert() {
  if (!activeReviewEnrollmentId) return;
  try {
    const res = window.SSCStore.approveEnrollment(activeReviewEnrollmentId);
    showGlobalToast(`Student "${res.student.name}" approved and added to active directory!`, true);
    closeEnrollmentReviewModal();
    if (window.AdminDashboard) {
      window.AdminDashboard.switchTab('students');
    }
  } catch (err) {
    alert(err.message);
  }
}

function rejectEnrollment() {
  if (!activeReviewEnrollmentId) return;
  if (confirm('Reject this enrollment application?')) {
    const notes = document.getElementById('aer-notes')?.value;
    window.SSCStore.updateEnrollmentStatus(activeReviewEnrollmentId, 'rejected', notes);
    showGlobalToast('Application marked as Rejected.', false);
    closeEnrollmentReviewModal();
  }
}

function deleteEnrollmentToBin() {
  if (!activeReviewEnrollmentId) return;
  if (confirm('Move this enrollment application to Recycle Bin?')) {
    window.SSCStore.deleteEnrollment(activeReviewEnrollmentId);
    showGlobalToast('Enrollment application moved to Recycle Bin.', true);
    closeEnrollmentReviewModal();
    if (window.AdminDashboard) {
      window.AdminDashboard.switchTab('enrollments');
    }
  }
}

// ==========================================================================
// 8. ADD STAFF MODAL
// ==========================================================================
function openRegisterStaffModal() {
  const modal = document.getElementById('admin-staff-modal');
  const form = document.getElementById('admin-staff-form');
  if (!modal || !form) return;
  form.reset();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeRegisterStaffModal() {
  const modal = document.getElementById('admin-staff-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function handleSaveStaffForm(e) {
  e.preventDefault();
  const name = document.getElementById('ast-name').value.trim();
  const email = document.getElementById('ast-email').value.trim();
  const phone = document.getElementById('ast-phone').value.trim();
  const role = document.getElementById('ast-role').value;

  try {
    const staff = window.SSCStore.registerStaff(name, email, phone, role);
    // Auto approve if registered by Director inside dashboard
    window.SSCStore.approveStaff(staff.id);
    showGlobalToast(`Staff account for "${name}" registered and activated.`, true);
    closeRegisterStaffModal();
  } catch (err) {
    alert(err.message);
  }
}

// ==========================================================================
// 9. OFFICIAL DELAYED FEE NOTICE GENERATOR, PNG & WHATSAPP SHARING
// ==========================================================================

function escapeNoticeHtml(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds the Official Delayed Fee Notice HTML matching the reference cream-and-espresso
 * parchment poster with SSC logo, megaphone NOTICE banner, student info card,
 * monthly fee payment details table, total pending pill, reminder copy,
 * Important Request highlight box, footer illustrations, and bottom brown wave.
 */
function generateDelayedNoticeCardHTML(noticeData) {
  const studentName = escapeNoticeHtml(noticeData.name || noticeData.studentName || 'Student');
  const studentClass = escapeNoticeHtml(noticeData.class || noticeData.studentClass || 'Class');
  const parentName = escapeNoticeHtml(noticeData.parentName || 'Parent');
  const totalPendingNum = Number(noticeData.totalPendingFee || 0);
  const totalPendingFormatted = totalPendingNum.toLocaleString('en-IN');
  const nextMonthDueDate = escapeNoticeHtml(noticeData.nextMonthDueDate || '05 Jan 2027');

  const fullTimeline = Array.isArray(noticeData.monthTimeline) ? noticeData.monthTimeline : [];
  const nonWaivedPendingCount = fullTimeline.filter(
    r => !r.isWaived && r.status !== 'Excused' && (r.status === 'Pending' || r.status === 'Partial')
  ).length;

  // Smart Month Range Rule:
  // - If total non-waived pending months <= 5: display only the most recent 5 months (ending at current month, not before joiningDate)
  // - If total non-waived pending months > 5: display ALL months from joiningDate up to current month
  const displayRows = nonWaivedPendingCount <= 5
    ? fullTimeline.slice(-5)
    : fullTimeline;

  const cellPadY = displayRows.length > 8 ? '4.5px' : '6px';

  const rowsHtml = displayRows.map((row, idx) => {
    const rowBg = idx % 2 === 0 ? '#FDFBF6' : '#F3E9D8';
    const isExcused = Boolean(row.isWaived || row.status === 'Excused');
    const isPaid = !isExcused && row.status === 'Paid';
    const isPartial = !isExcused && row.status === 'Partial';
    const hasAtt = row.attendancePct !== null && row.attendancePct !== undefined && row.attendancePct !== '';

    const statusBadge = isExcused
      ? `<div style="line-height:0;"><svg width="78" height="22" viewBox="0 0 78 22" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg"><rect x="0.5" y="0.5" width="77" height="21" rx="10.5" fill="#E7E5E4" stroke="#D6D3D1"/><circle cx="13" cy="11" r="6" fill="#78716C"/><path d="M10 11H16" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/><text x="23" y="15" fill="#44403C" font-size="10.5" font-weight="700" font-family="Arial, Helvetica, sans-serif">Excused</text></svg></div>${hasAtt ? `<div style="font-size:9px;color:#78716C;font-weight:700;margin-top:2px;line-height:1.1;">${escapeNoticeHtml(row.attendancePct)}% Att.</div>` : ''}`
      : isPaid
      ? `<svg width="68" height="22" viewBox="0 0 68 22" style="display:inline-block;vertical-align:middle;" xmlns="http://www.w3.org/2000/svg"><rect x="0.5" y="0.5" width="67" height="21" rx="10.5" fill="#4D9E51"/><path d="M12 11.2L15.2 14.3L21.5 8" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/><text x="27" y="15" fill="#FFFFFF" font-size="11" font-weight="700" font-family="Arial, Helvetica, sans-serif">Paid</text></svg>`
      : isPartial
      ? `<svg width="80" height="22" viewBox="0 0 80 22" style="display:inline-block;vertical-align:middle;" xmlns="http://www.w3.org/2000/svg"><rect x="0.5" y="0.5" width="79" height="21" rx="10.5" fill="#FDE68A" stroke="#F59E0B"/><circle cx="13" cy="11" r="6.5" fill="#B45309"/><path d="M13 7.2V11.6" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/><circle cx="13" cy="14.4" r="1.1" fill="#FFFFFF"/><text x="24" y="15" fill="#92400E" font-size="11" font-weight="700" font-family="Arial, Helvetica, sans-serif">Partial</text></svg>`
      : `<svg width="84" height="22" viewBox="0 0 84 22" style="display:inline-block;vertical-align:middle;" xmlns="http://www.w3.org/2000/svg"><rect x="0.5" y="0.5" width="83" height="21" rx="10.5" fill="#F6D2CD" stroke="#EAB5AE"/><circle cx="13" cy="11" r="6.5" fill="#C93329"/><path d="M13 7.2V11.6" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/><circle cx="13" cy="14.4" r="1.1" fill="#FFFFFF"/><text x="24" y="15" fill="#B42B22" font-size="11" font-weight="700" font-family="Arial, Helvetica, sans-serif">Pending</text></svg>`;

    const displayAmount = isExcused
      ? `&#8377;0`
      : isPaid
      ? `&#8377;${Number(row.monthlyFee || 0).toLocaleString('en-IN')}`
      : isPartial
      ? `&#8377;${Number(row.balance || 0).toLocaleString('en-IN')}<span style="display:block;font-size:9px;color:#705E53;font-weight:600;">(Paid &#8377;${Number(row.paidAmount || 0).toLocaleString('en-IN')})</span>`
      : `&#8377;${Number(row.balance || row.monthlyFee || 0).toLocaleString('en-IN')}`;

    const monthText = escapeNoticeHtml(`${row.monthFull} ${row.year}`);
    const lastDateText = isExcused ? '—' : escapeNoticeHtml(row.lastDate || '—');
    const payDateText = isExcused ? '—' : escapeNoticeHtml(row.paymentDate || '—');

    return `
      <tr style="background-color: ${rowBg}; border-top: 1px solid #E2D2BD;">
        <td style="padding: ${cellPadY} 10px; font-weight: 700; color: #2D1A0E; text-align: left; white-space: nowrap;">${monthText}</td>
        <td style="padding: ${cellPadY} 8px; font-weight: 500; color: #4A2C1D; text-align: center; white-space: nowrap;">${lastDateText}</td>
        <td style="padding: ${cellPadY} 8px; font-weight: 500; color: #4A2C1D; text-align: center; white-space: nowrap;">${payDateText}</td>
        <td style="padding: ${cellPadY} 8px; text-align: center; white-space: nowrap;">${statusBadge}</td>
        <td style="padding: ${cellPadY} 10px; font-weight: 800; color: ${isExcused ? '#78716C' : '#2D1A0E'}; text-align: right; white-space: nowrap;">${displayAmount}</td>
      </tr>
    `;
  }).join('');

  return `
    <div id="printable-delayed-notice-card"
         style="width: 590px; max-width: 100%; margin: 0 auto; background-color: #FAF3E5; color: #2D1A0E; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; border-radius: 14px; border: 2px solid #4E2F1E; box-sizing: border-box; overflow: hidden; box-shadow: 0 8px 24px rgba(45, 26, 14, 0.14);">

      <!-- Inner Ornate Cream Frame -->
      <div style="margin: 10px 10px 0 10px; border: 1.5px solid #B7997B; border-bottom: none; border-radius: 16px 16px 0 0; padding: 14px 16px 8px 16px; background-color: #FCF7EC; box-sizing: border-box;">

        <!-- Top SSC Logo Header -->
        <div style="display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 10px;">
          <img src="assets/images/ssc_logo.png" width="38" height="38" crossorigin="anonymous" alt="SSC" style="width: 38px; height: 38px; object-fit: contain; display: block;">
          <div style="width: 2px; height: 32px; background-color: #4E2F1E;"></div>
          <div style="text-align: left;">
            <div style="font-size: 23px; font-weight: 900; letter-spacing: 0.04em; color: #3D2214; line-height: 1;">SSC</div>
            <div style="font-size: 8.5px; font-weight: 700; letter-spacing: 0.09em; color: #4E2F1E; margin-top: 2px; text-transform: uppercase;">STUDENTS STUDY CIRCLE</div>
          </div>
        </div>

        <!-- Megaphone + NOTICE Banner Plaque -->
        <div style="display: flex; align-items: center; justify-content: center; gap: 8px; margin: 6px 0 12px 0;">
          <!-- Custom Inline Megaphone SVG -->
          <svg width="80" height="64" viewBox="0 0 96 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink: 0; display: block;">
            <!-- Sound Waves -->
            <path d="M77 20L87 12" stroke="#3D2214" stroke-width="3" stroke-linecap="round"/>
            <path d="M80 29L92 26" stroke="#3D2214" stroke-width="3" stroke-linecap="round"/>
            <path d="M78 39L89 41" stroke="#3D2214" stroke-width="3" stroke-linecap="round"/>
            <!-- Megaphone Handle -->
            <path d="M29 44L35 64C35.8 66.5 34.3 69 31.8 69.5L26.5 70.5C24.2 71 22 69.5 21.5 67.2L17 47" fill="#6D3F24" stroke="#3D2214" stroke-width="2.5" stroke-linejoin="round"/>
            <!-- Rear End Cap -->
            <ellipse cx="14" cy="41" rx="5.5" ry="9" transform="rotate(-16 14 41)" fill="#4E2F1E" stroke="#3D2214" stroke-width="2.5"/>
            <!-- Main Horn Cone -->
            <path d="M16 32L61 12C66 10 73 20 75 31C77 42 74 52 68 53L20 48C16 47 13 38 16 32Z" fill="#FAF0DC" stroke="#3D2214" stroke-width="2.8" stroke-linejoin="round"/>
            <!-- Brown Collar Band -->
            <path d="M17 31.5L32 24.8C34.5 32 35.5 39 34 49.4L20 48C16.5 47 14 38 17 31.5Z" fill="#7D4B2B" stroke="#3D2214" stroke-width="2.3"/>
            <!-- Golden Outer Cone Flare -->
            <ellipse cx="66" cy="32.5" rx="9" ry="20.5" transform="rotate(-12 66 32.5)" fill="#E39D3B" stroke="#3D2214" stroke-width="2.8"/>
            <ellipse cx="66" cy="32.5" rx="4.5" ry="13.5" transform="rotate(-12 66 32.5)" fill="#5A341E"/>
          </svg>

          <!-- NOTICE Plaque -->
          <div style="background-color: #4E2F1E; border-radius: 9px; padding: 5px; box-shadow: 0 4px 10px rgba(61, 34, 20, 0.22); flex: 1; max-width: 390px;">
            <div style="border: 1.5px solid #E5C89E; border-radius: 5px; padding: 2px 14px 8px 14px; text-align: center; position: relative;">
              <span style="position: absolute; top: 3px; left: 4px; width: 4px; height: 4px; border-radius: 9999px; background-color: #E5B975; display: block;"></span>
              <span style="position: absolute; top: 3px; right: 4px; width: 4px; height: 4px; border-radius: 9999px; background-color: #E5B975; display: block;"></span>
              <span style="position: absolute; bottom: 3px; left: 4px; width: 4px; height: 4px; border-radius: 9999px; background-color: #E5B975; display: block;"></span>
              <span style="position: absolute; bottom: 3px; right: 4px; width: 4px; height: 4px; border-radius: 9999px; background-color: #E5B975; display: block;"></span>
              <div style="font-family: Arial, Helvetica, sans-serif; font-size: 32px; font-weight: 900; letter-spacing: 0.18em; color: #FFFFFF; line-height: 1.05; padding-left: 0.18em; text-align: center; margin: 0;">NOTICE</div>
            </div>
          </div>
        </div>

        <!-- Student / Parent Details Box -->
        <div style="background-color: #FDFBF7; border: 1.5px solid #E5D7C3; border-radius: 11px; padding: 9px 14px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-shadow: 0 2px 6px rgba(61, 34, 20, 0.06);">
          <div style="flex: 1.25; font-size: 12px; line-height: 1.4;">
            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
              <!-- Graduation Cap Icon -->
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#4E2F1E" style="flex-shrink: 0;">
                <path d="M12 3L1 9L12 15L21 10.09V17H23V9L12 3ZM5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z"/>
              </svg>
              <span style="color: #4E2F1E; font-weight: 700;">Student Name:</span>
              <strong style="color: #1F1108; font-weight: 800;">${studentName}</strong>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <!-- School Building Icon -->
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#4E2F1E" style="flex-shrink: 0;">
                <path d="M12 3L2 9V11H4V20H20V11H22V9L12 3ZM10 18H6V13H10V18ZM14 18H12V13H14V18ZM18 18H16V13H18V18Z"/>
              </svg>
              <span style="color: #4E2F1E; font-weight: 700;">Class:</span>
              <strong style="color: #1F1108; font-weight: 800;">${studentClass}</strong>
            </div>
          </div>

          <div style="width: 1px; height: 34px; background-color: #D7C6B0; flex-shrink: 0;"></div>

          <div style="flex: 1; display: flex; align-items: center; gap: 8px; font-size: 12px;">
            <!-- Parent Person Icon -->
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#4E2F1E" style="flex-shrink: 0;">
              <path d="M12 12C14.76 12 17 9.76 17 7C17 4.24 14.76 2 12 2C9.24 2 7 4.24 7 7C7 9.76 9.24 12 12 12ZM12 14C7.58 14 4 16.24 4 19V21H20V19C20 16.24 16.42 14 12 14Z"/>
            </svg>
            <div>
              <span style="color: #4E2F1E; font-weight: 700;">Parent Name:</span>
              <strong style="color: #1F1108; font-weight: 800;"> ${parentName}</strong>
            </div>
          </div>
        </div>

        <!-- Divider + Capsule Title -->
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
          <div style="flex: 1; height: 2px; background-color: #5C3520;"></div>
          <div style="background-color: #5C3520; border-radius: 9999px; padding: 2px 16px; display: inline-block; line-height: 0;">
            <svg width="234" height="22" viewBox="0 0 234 22" style="display: block;" xmlns="http://www.w3.org/2000/svg">
              <text x="4" y="15.5" fill="#FFFFFF" font-size="12" font-weight="800" font-family="Arial, Helvetica, sans-serif">MONTHLY FEE PAYMENT DETAILS</text>
            </svg>
          </div>
          <div style="flex: 1; height: 2px; background-color: #5C3520;"></div>
        </div>

        <!-- Monthly Fee Payment Details Table -->
        <div style="border: 1.5px solid #D5C1A9; border-radius: 10px; overflow: hidden; background-color: #FDFBF6; margin-bottom: 10px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 11.5px;">
            <thead>
              <tr style="background-color: #6E4125; color: #FFFFFF;">
                <th style="padding: 7px 10px; text-align: left; font-weight: 700;">Month</th>
                <th style="padding: 7px 8px; text-align: center; font-weight: 700;">Last Date</th>
                <th style="padding: 7px 8px; text-align: center; font-weight: 700;">Payment Date</th>
                <th style="padding: 7px 8px; text-align: center; font-weight: 700;">Status</th>
                <th style="padding: 7px 10px; text-align: right; font-weight: 700;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>

        <!-- TOTAL PENDING FEE Dark Brown Pill Bar -->
        <div style="display: flex; justify-content: center; margin: 10px 0 11px 0;">
          <div style="background-color: #542F1B; color: #FFFFFF; padding: 5px 22px; border-radius: 9999px; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 3px 8px rgba(58, 34, 20, 0.2);">
            <!-- Money Bag Icon -->
            <svg width="20" height="22" viewBox="0 0 24 26" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink: 0; display: block;">
              <path d="M9 3H15L14 6.5H10L9 3Z" fill="#DF9C38" stroke="#F8D88A" stroke-width="1"/>
              <path d="M10 6.5H14C17.8 9 20.5 13 20.5 17.5C20.5 21.5 17.2 24 12 24C6.8 24 3.5 21.5 3.5 17.5C3.5 13 6.2 9 10 6.5Z" fill="#E3A13E" stroke="#FCE29C" stroke-width="1"/>
              <text x="8.5" y="19" fill="#4E2F1E" font-size="10.5" font-weight="900" font-family="Arial, sans-serif">&#8377;</text>
            </svg>
            <svg width="166" height="22" viewBox="0 0 166 22" style="display: block; flex-shrink: 0;" xmlns="http://www.w3.org/2000/svg">
              <text x="2" y="16" fill="#FFFFFF" font-size="14" font-weight="800" font-family="Arial, Helvetica, sans-serif">TOTAL PENDING FEE:</text>
            </svg>
            <svg width="${Math.max(44, String(totalPendingFormatted).length * 10 + 14)}" height="22" viewBox="0 0 ${Math.max(44, String(totalPendingFormatted).length * 10 + 14)} 22" style="display: block; flex-shrink: 0;" xmlns="http://www.w3.org/2000/svg">
              <text x="0" y="16.5" fill="#F5C358" font-size="16" font-weight="900" font-family="Arial, Helvetica, sans-serif">&#8377;${totalPendingFormatted}</text>
            </svg>
          </div>
        </div>

        <!-- Reminder Paragraph Copy -->
        <div style="padding: 0 6px; font-size: 12px; line-height: 1.48; color: #2D1A0E;">
          <p style="font-size: 13.5px; font-weight: 800; margin: 0 0 5px 0; color: #221209;">Dear ${parentName},</p>
          <p style="margin: 0 0 4px 0;">This is to inform you that your child <strong style="color: #221209;">${studentName}</strong>&#8217;s tuition fee for the above-mentioned months is still pending.</p>
          <p style="margin: 0 0 4px 0;">The payment due dates have already passed, but we have not yet received the pending fee.</p>
          <p style="margin: 0 0 4px 0;">We kindly request you to pay the outstanding amount of <strong style="color: #221209;">&#8377;${totalPendingFormatted}</strong> as soon as possible.</p>
          <p style="margin: 0 0 8px 0;">If you are facing any difficulty regarding the fee payment, please feel free to approach the management. We are happy to assist you.</p>
        </div>

        <!-- Amber Important Request Highlight Box -->
        <div style="background-color: #F7E1B6; border: 1px solid #E5C285; border-radius: 10px; padding: 8px 12px; margin: 6px 4px 10px 4px; display: flex; align-items: center; gap: 11px;">
          <!-- Calendar + Clock Icon -->
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink: 0;">
            <rect x="4" y="7" width="22" height="21" rx="3" stroke="#4E2F1E" stroke-width="2.2" fill="#FDF6E8"/>
            <path d="M4 13H26" stroke="#4E2F1E" stroke-width="2.2"/>
            <path d="M10 4V8M20 4V8" stroke="#4E2F1E" stroke-width="2.2" stroke-linecap="round"/>
            <rect x="8" y="16" width="3" height="3" fill="#4E2F1E"/>
            <rect x="13" y="16" width="3" height="3" fill="#4E2F1E"/>
            <rect x="8" y="21" width="3" height="3" fill="#4E2F1E"/>
            <circle cx="25" cy="25" r="7.5" fill="#FDF6E8" stroke="#4E2F1E" stroke-width="2.2"/>
            <path d="M25 21V25L27.5 26.5" stroke="#4E2F1E" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <div style="width: 1.5px; height: 32px; background-color: #CFA76A; flex-shrink: 0;"></div>
          <div style="font-size: 11.5px; line-height: 1.38; color: #2D1A0E;">
            <div style="font-size: 12.5px; font-weight: 800; color: #8A2C1B; margin-bottom: 1px;">&#9733; Important Request: &#9733;</div>
            <div>
              From next month onwards, kindly ensure that the tuition fee is paid on or before the
              <strong style="color: #8A2C1B;">${nextMonthDueDate}</strong> of every month.
            </div>
          </div>
        </div>

        <!-- Centered Closing Sentence -->
        <div style="text-align: center; font-size: 12px; font-weight: 600; color: #2D1A0E; margin: 2px 0 8px 0;">
          Thank you for your understanding and cooperation.
        </div>

        <!-- Footer Sign-off & Illustrations Row -->
        <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; padding-top: 2px;">
          <!-- Left: Stacked Books + Management Regards -->
          <div style="display: flex; align-items: flex-end; gap: 12px;">
            <svg width="74" height="52" viewBox="0 0 86 60" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink: 0; display: block;">
              <!-- Bottom Book -->
              <path d="M8 43L62 35L78 44L22 54L8 43Z" fill="#FAF0DC" stroke="#4E2F1E" stroke-width="2" stroke-linejoin="round"/>
              <path d="M8 43L22 54V58L8 47V43Z" fill="#8D5836" stroke="#4E2F1E" stroke-width="1.8"/>
              <path d="M22 54L78 44V49L22 58V54Z" fill="#D8C2A2" stroke="#4E2F1E" stroke-width="1.8"/>
              <!-- Middle Book -->
              <path d="M12 29L60 22L74 30L24 38L12 29Z" fill="#7D4A2A" stroke="#4E2F1E" stroke-width="2" stroke-linejoin="round"/>
              <path d="M12 29L24 38V43L12 34V29Z" fill="#5A331C" stroke="#4E2F1E" stroke-width="1.8"/>
              <path d="M24 38L74 30V35L24 43V38Z" fill="#FAF0DC" stroke="#4E2F1E" stroke-width="1.8"/>
              <!-- Top Book -->
              <path d="M6 15L52 8L68 17L20 25L6 15Z" fill="#9E623D" stroke="#4E2F1E" stroke-width="2" stroke-linejoin="round"/>
              <path d="M6 15L20 25V30L6 20V15Z" fill="#6D3F24" stroke="#4E2F1E" stroke-width="1.8"/>
              <path d="M20 25L68 17V22L20 30V25Z" fill="#FAF0DC" stroke="#4E2F1E" stroke-width="1.8"/>
            </svg>
            <div style="font-size: 12px; line-height: 1.35; color: #2D1A0E; padding-bottom: 4px;">
              <div>Regards,</div>
              <div style="font-weight: 800;">Management</div>
              <div style="font-weight: 800;">SSC Students Study Circle</div>
            </div>
          </div>

          <!-- Right: Pencil Cup Holder with SSC Splatter Emblem -->
          <svg width="64" height="70" viewBox="0 0 72 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink: 0; display: block;">
            <!-- Pencils / Pens sticking out -->
            <path d="M23 36L16 10L21 5L26 10L30 36" fill="#E9B76B" stroke="#4E2F1E" stroke-width="2" stroke-linejoin="round"/>
            <path d="M16 10L18.5 6L21 5L23.5 6.5L26 10Z" fill="#F4D39E" stroke="#4E2F1E" stroke-width="1.4"/>
            <path d="M35 36L39 14H46L42 36" fill="#7C4A2B" stroke="#4E2F1E" stroke-width="2" stroke-linejoin="round"/>
            <path d="M46 36L56 17L62 20L52 36" fill="#5A331C" stroke="#4E2F1E" stroke-width="2" stroke-linejoin="round"/>
            <!-- Cup Body -->
            <path d="M15 34H57L53 72C52.5 75 45 77 36 77C27 77 19.5 75 19 72L15 34Z" fill="#FDF6E8" stroke="#4E2F1E" stroke-width="2.2" stroke-linejoin="round"/>
            <ellipse cx="36" cy="34" rx="21" ry="4" fill="#E8D7BC" stroke="#4E2F1E" stroke-width="2"/>
            <!-- Mini Ink Splatter Mark on Cup -->
            <circle cx="36" cy="56" r="6" fill="#3D2214"/>
            <circle cx="28" cy="53" r="2.2" fill="#3D2214"/>
            <circle cx="44" cy="53" r="2" fill="#3D2214"/>
            <circle cx="33" cy="47" r="2" fill="#3D2214"/>
            <circle cx="41" cy="63" r="2.2" fill="#3D2214"/>
            <circle cx="31" cy="64" r="1.7" fill="#3D2214"/>
          </svg>
        </div>

      </div>

      <!-- Smooth Decorative Two-Tone Brown Footer Wave -->
      <svg viewBox="0 0 600 32" width="100%" height="28" preserveAspectRatio="none" style="display: block; width: 100%; height: 28px; margin-top: -4px;">
        <path d="M0,18 Q180,30 370,12 T600,16 L600,32 L0,32 Z" fill="#C9A87D"/>
        <path d="M0,24 Q200,32 390,14 T600,20 L600,32 L0,32 Z" fill="#4E2F1E"/>
      </svg>
    </div>
  `;
}
window.generateDelayedNoticeCardHTML = generateDelayedNoticeCardHTML;

/**
 * Generates PNG Blob of Official Delayed Fee Notice at scale: 2
 */
async function generateDelayedNoticeImageBlob(noticeData) {
  return renderHtmlToPngBlob(
    generateDelayedNoticeCardHTML(noticeData),
    '#printable-delayed-notice-card',
    590,
    '#FAF3E5'
  );
}
window.generateDelayedNoticeImageBlob = generateDelayedNoticeImageBlob;

/**
 * Opens Official Delayed Fee Notice Modal for a given studentId
 */
function openDelayedFeeNoticeModal(studentId) {
  const modal = document.getElementById('admin-delayed-notice-modal');
  const content = document.getElementById('admin-delayed-notice-content');
  if (!modal || !content) return;

  let record = null;
  if (typeof window.getDelayedFeeRecordsData === 'function') {
    const delayed = window.getDelayedFeeRecordsData();
    record = (delayed.records || []).find(r => Number(r.studentId) === Number(studentId)) || null;
  }

  // Fallback build if called externally
  if (!record && window.SSCStore) {
    const student = window.SSCStore.getStudentById(Number(studentId));
    if (!student) {
      showGlobalToast('Student record not found.', false);
      return;
    }
    const now = new Date();
    const curY = now.getFullYear();
    const curM = now.getMonth() + 1;
    let nextM = curM + 1;
    let nextY = curY;
    if (nextM > 12) { nextM = 1; nextY++; }
    record = {
      studentId: student.id,
      name: student.name,
      class: student.class,
      parentName: student.parentName || student.fatherName || 'Parent',
      phone: student.phone || '',
      totalPendingFee: 0,
      nextMonthDueDate: calculateStudentMonthlyDueDate(student, nextY, nextM),
      monthTimeline: []
    };
  }

  if (!record) {
    showGlobalToast('No delayed fee record found for this student.', false);
    return;
  }

  window.currentActiveNoticeData = record;
  content.innerHTML = `<div class="notice-preview-scroll">${generateDelayedNoticeCardHTML(record)}</div>`;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}
window.openDelayedFeeNoticeModal = openDelayedFeeNoticeModal;

function closeDelayedNoticeModal() {
  const modal = document.getElementById('admin-delayed-notice-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}
window.closeDelayedNoticeModal = closeDelayedNoticeModal;

function getSafeNoticeFilename(studentName) {
  const cleanName = String(studentName || 'Student')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'Student';
  return `SSC-Delayed-Notice-${cleanName}.png`;
}

/**
 * Generates high-res PNG and sends Notice via Mobile Web Share OR Desktop Clipboard + wa.me
 */
async function shareDelayedNoticeOnWhatsApp(noticeData) {
  const studentName = noticeData.name || noticeData.studentName || 'Student';
  const filename = getSafeNoticeFilename(studentName);
  let phone = (noticeData.phone || '').replace(/\D/g, '');
  if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);

  showGlobalToast('Generating high-resolution Notice image...', true);

  try {
    const blob = await generateDelayedNoticeImageBlob(noticeData);
    await sharePngBlobOnWhatsApp({
      blob,
      filename,
      title: `SSC Fee Notice - ${studentName}`,
      text: `Official Tuition Fee Notice for ${studentName} - SSC Students Study Circle`,
      phone,
      copiedMessage: 'Notice image copied! Press Ctrl+V in the WhatsApp chat that just opened.',
      savedMessage: 'Notice image saved! Attach it in the WhatsApp chat opening now.'
    });
  } catch (err) {
    console.error('Failed to generate/share delayed notice:', err);
    showGlobalToast(`Notice Image Error: ${err.message || 'Could not generate image'}`, false);
  }
}
window.shareDelayedNoticeOnWhatsApp = shareDelayedNoticeOnWhatsApp;

function shareCurrentNoticeImage() {
  if (!window.currentActiveNoticeData) {
    showGlobalToast('No active notice found to share.', false);
    return Promise.resolve();
  }
  return shareDelayedNoticeOnWhatsApp(window.currentActiveNoticeData);
}
window.shareCurrentNoticeImage = shareCurrentNoticeImage;

async function downloadCurrentNoticeImage() {
  if (!window.currentActiveNoticeData) {
    showGlobalToast('No active notice found to download.', false);
    return;
  }
  try {
    showGlobalToast('Rendering Notice PNG image...', true);
    const blob = await generateDelayedNoticeImageBlob(window.currentActiveNoticeData);
    const filename = getSafeNoticeFilename(window.currentActiveNoticeData.name || window.currentActiveNoticeData.studentName);
    downloadReceiptBlob(blob, filename);
    showGlobalToast('Notice image downloaded successfully!', true);
  } catch (err) {
    showGlobalToast(`Download failed: ${err.message}`, false);
  }
}
window.downloadCurrentNoticeImage = downloadCurrentNoticeImage;

/**
 * Isolated single-page A4 Portrait printing for Official Delayed Fee Notice
 */
function printOfficialNotice() {
  const noticeCard = document.getElementById('printable-delayed-notice-card');
  if (!noticeCard) {
    window.print();
    return;
  }

  let iframe = document.getElementById('notice-print-frame');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'notice-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);
  }

  const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Official Tuition Fee Notice - Students Study Circle</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      color: #2D1A0E;
      height: auto;
      overflow: hidden;
    }
    .print-wrapper {
      width: 100%;
      max-width: 630px;
      margin: 4px auto;
      page-break-inside: avoid !important;
      page-break-after: avoid !important;
      page-break-before: avoid !important;
      max-height: 95vh;
      overflow: hidden;
    }
    #printable-delayed-notice-card {
      width: 100% !important;
      max-width: 630px !important;
      box-shadow: none !important;
      page-break-inside: avoid !important;
    }
  </style>
</head>
<body>
  <div class="print-wrapper">
    ${noticeCard.outerHTML}
  </div>
</body>
</html>`);
  iframeDoc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.warn('Notice iframe print error, falling back to window.print():', e);
      window.print();
    }
  }, 250);
}
window.printOfficialNotice = printOfficialNotice;

