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
    ? `Move student "${name}" to Recycle Bin?\n\nℹ️ Note: This student has ${feeCount} recorded fee transaction(s). Moving to Recycle Bin safely preserves all student details & fee history so you can restore or permanently delete anytime.`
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
  const payment = (student.feeHistory || []).find(p => p.year === currentYear && p.month === currentMonth)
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
  if (notesInput) notesInput.value = payment ? (payment.notes || '') : '';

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

  const confirmMsg = `Reset Fee to Pending (Unpaid)?\n\nStudent: ${student ? student.name : 'Student'}\nMonth: ${monthName} ${activePaymentTarget.year}\n\n⚠️ This will delete this month's payment record from the local ledger and Supabase cloud database, returning this month's status back to Pending.`;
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
 * Render high-resolution receipt PNG Blob (scale: 2) using html2canvas
 */
async function generateReceiptImageBlob(receiptData) {
  if (typeof html2canvas !== 'function') {
    throw new Error('html2canvas library is not loaded');
  }

  // Create temporary offscreen container
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '540px';
  container.style.backgroundColor = '#FAF7F2';
  container.style.zIndex = '-9999';
  container.innerHTML = generateReceiptCardHTML(receiptData);

  document.body.appendChild(container);
  const cardElement = container.querySelector('#printable-receipt-card') || container;

  try {
    // Wait for logo image to load
    const imgs = Array.from(cardElement.querySelectorAll('img'));
    await Promise.all(imgs.map(img => {
      if (img.complete) return Promise.resolve();
      if (img.decode) return img.decode().catch(() => {});
      return new Promise(resolve => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    }));

    // Render using html2canvas at scale: 2 for ultra-sharp DPI
    const canvas = await html2canvas(cardElement, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#FAF7F2',
      logging: false
    });

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(b => {
        if (b) resolve(b);
        else reject(new Error('Failed to generate receipt image blob'));
      }, 'image/png', 1.0);
    });

    return blob;
  } finally {
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
  }
}
window.generateReceiptImageBlob = generateReceiptImageBlob;

/**
 * Triggers instant browser download of a given receipt blob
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
 * Smart Mobile & Desktop WhatsApp Receipt Image Sharing Flow:
 * - Mobile / Web Share API Level 2: 1-tap direct share sheet with PNG file attached
 * - Desktop: Copies PNG directly to clipboard (fallback download) + opens WhatsApp chat for 1-tap Ctrl+V
 */
async function shareReceiptImageOnWhatsApp(receiptData) {
  const studentName = receiptData.studentName || 'Student';
  const receiptNo = receiptData.receiptNo || 'REC-' + Date.now();
  const phone = (receiptData.phone || '').replace(/\D/g, '').slice(-10);
  const filename = `SSC-Receipt-${receiptNo}.png`;

  showGlobalToast('Generating high-resolution receipt image...', true);

  try {
    const blob = await generateReceiptImageBlob(receiptData);
    const receiptFile = new File([blob], filename, { type: 'image/png' });

    // Check for native mobile file sharing support
    const canShareFiles = (
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [receiptFile] })
    );

    if (canShareFiles && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          files: [receiptFile],
          title: 'SSC Tuition Fee Receipt',
          text: `Official Fee Receipt for ${studentName} - Students Study Circle`
        });
        showGlobalToast('Receipt image shared successfully!', true);
        return;
      } catch (err) {
        if (err.name === 'AbortError') {
          return; // User cancelled native share sheet
        }
        console.warn('Native share failed, falling back to desktop flow:', err);
      }
    }

    // Desktop PC Clipboard Flow:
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

    if (!copiedToClipboard) {
      downloadReceiptBlob(blob, filename);
      showGlobalToast('Receipt image saved! Attach it in the WhatsApp chat opening now.', true);
    } else {
      showGlobalToast('Receipt image copied! Press Ctrl+V in the WhatsApp chat that just opened.', true);
    }

    // Open WhatsApp chat in a new tab
    const targetPhone = phone.length === 10 ? `91${phone}` : '';
    const waUrl = targetPhone ? `https://wa.me/${targetPhone}` : 'https://web.whatsapp.com';
    window.open(waUrl, '_blank');

  } catch (err) {
    console.error('Failed to generate/share receipt:', err);
    showGlobalToast(`Receipt Error: ${err.message || 'Could not generate image'}`, false);

    // Fallback: open WhatsApp with standard text receipt
    const cleanPhone = phone.length === 10 ? `91${phone}` : '';
    if (cleanPhone) {
      const waReceiptUrl = window.SSCStore && typeof window.SSCStore.getWhatsAppReceiptUrl === 'function'
        ? window.SSCStore.getWhatsAppReceiptUrl(receiptNo, studentName, receiptData.studentClass || '', receiptData.month || '', receiptData.amount || 0, receiptData.displayDate || receiptData.date || '', receiptData.mode || 'Cash', phone)
        : `https://wa.me/${cleanPhone}`;
      window.open(waReceiptUrl, '_blank');
    }
  }
}
window.shareReceiptImageOnWhatsApp = shareReceiptImageOnWhatsApp;

function shareCurrentReceiptImage() {
  if (!window.currentActiveReceiptData) {
    showGlobalToast('No active receipt found to share.', false);
    return;
  }
  shareReceiptImageOnWhatsApp(window.currentActiveReceiptData);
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
          <span>📱 Share Image on WhatsApp</span>
        </button>
        <button type="button" id="btn-download-receipt-png" onclick="downloadCurrentReceiptImage()" 
           class="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-brand-dark font-semibold text-xs flex items-center gap-1.5 transition border border-stone-200 cursor-pointer">
          <span>⬇️ Save PNG</span>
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
