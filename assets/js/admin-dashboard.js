/**
 * SSC Students Study Circle - Admin Dashboard Controller (v4.0)
 * Architecture: Centralized Reactive Store (SSCStore) Single Source of Truth
 * 
 * Features:
 * 1. Primary Admin Tabs + Settings Dropdown Menu
 * 2. Real-Time Overview Metrics (Active Students, Pending Enrollments, Revenue, Books)
 * 3. Student Management Workspace with Top Class Count Pills (LKG to 10th Class)
 * 4. Month-Wise Fee Ledger (Jan to Dec Tabs, Auto-derived Due Dates, Partial Payment Accumulation)
 * 5. Structured Books Catalog & Class Management
 * 6. Enrollment Review & 1-Click Conversion to Active Student
 * 7. Staff & Roles, Alerts, and Supabase / Database Cloud Settings
 */

// Global Dashboard State
let currentAdminTab = 'overview';
window.currentAdminTab = currentAdminTab;
window.currentLedgerYear = 2026;
window.currentLedgerMonth = new Date().getMonth() + 1; // 1 to 12
let adminDelayedSearch = '';

// ==========================================================================
// DYNAMIC YEAR & CUSTOM YEAR MANAGEMENT FOR FEE LEDGER
// ==========================================================================
function getAvailableLedgerYears() {
  const currentSysYear = new Date().getFullYear();
  const maxEndYear = Math.max(2035, currentSysYear + 5);
  const yearsSet = new Set();
  
  for (let y = 2025; y <= maxEndYear; y++) {
    yearsSet.add(y);
  }

  try {
    const saved = localStorage.getItem('ssc_custom_ledger_years');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        parsed.forEach(y => {
          const num = Number(y);
          if (!isNaN(num) && num >= 2000 && num <= 2100) {
            yearsSet.add(num);
          }
        });
      }
    }
  } catch (e) {
    console.warn('Error reading custom ledger years from localStorage:', e);
  }

  if (window.currentLedgerYear && !isNaN(Number(window.currentLedgerYear))) {
    const num = Number(window.currentLedgerYear);
    if (num >= 2000 && num <= 2100) {
      yearsSet.add(num);
    }
  }

  return Array.from(yearsSet).sort((a, b) => a - b);
}
window.getAvailableLedgerYears = getAvailableLedgerYears;

function saveCustomLedgerYear(yearNum) {
  const num = Number(yearNum);
  if (isNaN(num) || num < 2000 || num > 2100) return;
  try {
    let customYears = [];
    const saved = localStorage.getItem('ssc_custom_ledger_years');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) customYears = parsed;
    }
    if (!customYears.includes(num)) {
      customYears.push(num);
      customYears.sort((a, b) => a - b);
      localStorage.setItem('ssc_custom_ledger_years', JSON.stringify(customYears));
    }
  } catch (e) {
    console.warn('Error saving custom ledger year:', e);
  }
}
window.saveCustomLedgerYear = saveCustomLedgerYear;

function promptCustomLedgerYear() {
  const current = window.currentLedgerYear || 2026;
  const input = prompt('Enter a 4-digit custom year (e.g. 2036, 2040):', String(current + 1));
  const select = document.getElementById('admin-ledger-year-select');
  if (input === null) {
    if (select) select.value = String(window.currentLedgerYear || 2026);
    return;
  }
  const clean = input.trim();
  const yearNum = parseInt(clean, 10);
  if (!/^\d{4}$/.test(clean) || isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
    alert('Please enter a valid 4-digit year between 2000 and 2100 (e.g. 2036).');
    if (select) select.value = String(window.currentLedgerYear || 2026);
    return;
  }

  saveCustomLedgerYear(yearNum);
  window.currentLedgerYear = yearNum;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderFeesManagementTab(container);
  showGlobalToast(`Fee Ledger updated to year ${yearNum}.`, true);
}
window.promptCustomLedgerYear = promptCustomLedgerYear;

let adminStudentSearch = '';
let adminStudentClassFilter = 'all';
let adminStudentStatusFilter = 'all';
let adminStudentSort = 'class-asc';
let adminLedgerSort = 'class-asc';
let adminLedgerStatusFilter = 'all';
let adminEnrollmentFilter = 'all';

function showGlobalToast(msg, isSuccess = true) {
  if (typeof window.showToast === 'function') {
    window.showToast(msg, isSuccess);
  }
}

// ==========================================================================
// INITIALIZATION & REACTIVE BINDINGS
// ==========================================================================
function initAdminDashboard() {
  renderAdminHeader();
  renderAdminTabContent();
  setupAdminTabListeners();
  setupSettingsDropdownListeners();

  // Cross-device sync: fetch latest enrollments submitted from any mobile device
  syncEnrollmentsFromCloud();

  // Real-time synchronization with centralized reactive store (SSCStore)
  window.addEventListener('sscDataUpdated', () => {
    renderAdminHeader();
    renderAdminTabContent();
    syncPublicViews();
  });

  window.addEventListener('sscStateChanged', () => {
    renderAdminHeader();
    renderAdminTabContent();
    syncPublicViews();
  });

  window.addEventListener('CLOUD_SYNC_COMPLETE', () => {
    renderAdminHeader();
    renderAdminTabContent();
    syncPublicViews();
  });

  window.addEventListener('STUDENTS_SYNCED_FROM_CLOUD', () => {
    renderAdminHeader();
    renderAdminTabContent();
    syncPublicViews();
  });

  window.addEventListener('sscAuthStateChanged', (e) => {
    checkAdminAuthView(e.detail.isLoggedIn);
  });

  checkAdminAuthView(window.AdminAuth && window.AdminAuth.isLoggedIn());
}

function checkAdminAuthView(isLoggedIn) {
  const authContainer = document.getElementById('admin-auth-view');
  const dashboardContainer = document.getElementById('admin-dashboard-view');
  if (!authContainer || !dashboardContainer) return;

  if (isLoggedIn) {
    authContainer.classList.add('hidden');
    dashboardContainer.classList.remove('hidden');
    renderAdminHeader();
    renderAdminTabContent();
  } else {
    authContainer.classList.remove('hidden');
    dashboardContainer.classList.add('hidden');
  }

  // Update header buttons visibility (Hide on Admin page or when logged in)
  if (typeof window.updateNavbarEnrollButton === 'function') {
    window.updateNavbarEnrollButton(window.location.hash.replace('#', '') || 'home');
  }
}

// ==========================================================================
// NAVIGATION CONTROLLER (6 Primary Tabs + Settings Dropdown)
// ==========================================================================
function switchAdminTab(tabName) {
  currentAdminTab = tabName;
  window.currentAdminTab = tabName;

  // Cross-device sync: refresh latest enrollments whenever opening Enrollments or Overview
  if (tabName === 'enrollments' || tabName === 'overview') {
    syncEnrollmentsFromCloud();
  }
  document.title = 'Admin';

  const isSettingsSubtab = ['staff', 'notifications', 'settings', 'recyclebin'].includes(tabName);

  // Update primary tabs style
  document.querySelectorAll('.admin-nav-tab').forEach(tab => {
    const isTarget = tab.getAttribute('data-tab') === tabName;
    tab.classList.toggle('is-active', isTarget);
    tab.setAttribute('aria-selected', isTarget ? 'true' : 'false');
  });

  // Update settings dropdown button style
  const settingsBtn = document.getElementById('admin-settings-btn');
  if (settingsBtn) {
    settingsBtn.classList.toggle('is-active', isSettingsSubtab);
    settingsBtn.setAttribute('aria-expanded', 'false');
  }

  // Close settings menu if open
  const menu = document.getElementById('admin-settings-menu');
  if (menu) menu.classList.add('hidden');

  renderAdminTabContent();
  if (typeof window.updateNavbarEnrollButton === 'function') {
    window.updateNavbarEnrollButton();
  }
}

function positionAdminSettingsMenu() {
  const btn = document.getElementById('admin-settings-btn');
  const menu = document.getElementById('admin-settings-menu');
  const tabBar = document.getElementById('admin-nav-tab-bar');
  if (!btn || !menu) return;

  const isHorizontalScrollMode = tabBar && window.getComputedStyle(tabBar).overflowX !== 'visible';
  if (isHorizontalScrollMode) {
    menu.style.position = 'fixed';
    menu.style.top = '0px';
    menu.style.left = '0px';
    menu.style.right = 'auto';
    menu.style.zIndex = '60';

    // Measure actual fixed containing-block origin (handles transformed parent sections like .animate-page-enter)
    const origin = menu.getBoundingClientRect();
    const rect = btn.getBoundingClientRect();
    const menuWidth = menu.offsetWidth || 224;
    const targetTop = rect.bottom + 8;
    const targetLeft = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));

    menu.style.top = `${Math.round(targetTop - origin.top)}px`;
    menu.style.left = `${Math.round(targetLeft - origin.left)}px`;
  } else {
    menu.style.position = '';
    menu.style.top = '';
    menu.style.left = '';
    menu.style.right = '';
    menu.style.zIndex = '';
  }
}

function closeAdminSettingsMenu() {
  const menu = document.getElementById('admin-settings-menu');
  const btn = document.getElementById('admin-settings-btn');
  if (menu) menu.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function setupAdminTabListeners() {
  document.querySelectorAll('.admin-nav-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      const tabName = tab.getAttribute('data-tab');
      if (tabName) switchAdminTab(tabName);
    });
  });
}

function setupSettingsDropdownListeners() {
  document.addEventListener('click', (e) => {
    const wrapper = document.getElementById('admin-settings-dropdown-wrapper');
    const menu = document.getElementById('admin-settings-menu');
    if (wrapper && menu && !wrapper.contains(e.target)) {
      closeAdminSettingsMenu();
    }
  });

  const tabBar = document.getElementById('admin-nav-tab-bar');
  if (tabBar) {
    tabBar.addEventListener('scroll', () => {
      const menu = document.getElementById('admin-settings-menu');
      if (menu && !menu.classList.contains('hidden')) {
        closeAdminSettingsMenu();
      }
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    const menu = document.getElementById('admin-settings-menu');
    if (menu && !menu.classList.contains('hidden')) {
      positionAdminSettingsMenu();
    }
  });

  window.addEventListener('scroll', () => {
    const menu = document.getElementById('admin-settings-menu');
    if (menu && !menu.classList.contains('hidden') && menu.style.position === 'fixed') {
      closeAdminSettingsMenu();
    }
  }, { passive: true });
}

window.toggleAdminSettingsDropdown = function(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('admin-settings-menu');
  const btn = document.getElementById('admin-settings-btn');
  if (!menu) return;
  const willOpen = menu.classList.contains('hidden');
  menu.classList.toggle('hidden');
  if (btn) btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  if (willOpen) {
    positionAdminSettingsMenu();
  }
};

window.selectAdminSettingsItem = function(tabName) {
  switchAdminTab(tabName);
};

// ==========================================================================
// ADMIN HEADER (User Info, Unread Badges, Supabase Badge)
// ==========================================================================
function renderAdminHeader() {
  const user = window.AdminAuth?.getCurrentUser();
  const userNameEl = document.getElementById('admin-user-name');
  const userRoleEl = document.getElementById('admin-user-role');
  const cloudBadgeEl = document.getElementById('admin-cloud-badge');
  const unreadNotifsBadge = document.getElementById('admin-unread-notifs-badge');
  const settingsBadge = document.getElementById('admin-settings-badge');
  const menuAlertsBadge = document.getElementById('admin-menu-alerts-badge');

  if (userNameEl && user) userNameEl.textContent = user.name;
  if (userRoleEl && user) {
    const isAdmin = user.role === 'admin' || user.role === 'director';
    userRoleEl.textContent = isAdmin ? 'Owner / Director' : 'Faculty / Staff';
    userRoleEl.className = isAdmin
      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F7EED3] text-[#6B4E1B] border border-[#EAD7A4]'
      : 'px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-900 border border-blue-200';
  }

  if (cloudBadgeEl && window.DatabaseService) {
    const isCloud = window.DatabaseService.isSupabaseConnected();
    cloudBadgeEl.innerHTML = isCloud
      ? `<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span><span class="text-[#1F7A53] font-medium">Supabase Connected</span>`
      : `<span class="w-2 h-2 rounded-full bg-amber-500"></span><span class="text-[#7A5622] font-medium">Local Persistent Store</span>`;
  }

  // Unread notifications badge
  if (window.DatabaseService) {
    const count = window.DatabaseService.getUnreadNotificationsCount();
    if (unreadNotifsBadge) {
      unreadNotifsBadge.textContent = count;
      unreadNotifsBadge.className = count > 0
        ? 'admin-pill-badge absolute -top-1.5 -right-1.5 min-w-[19px] h-[18px] px-1.5 rounded-full bg-[#C85A32] text-[#FAF6F0] font-bold text-[10px] leading-none ring-2 ring-white'
        : 'admin-pill-badge hidden';
    }
    if (settingsBadge) {
      settingsBadge.textContent = count;
      settingsBadge.className = count > 0
        ? 'admin-pill-badge min-w-[20px] h-[18px] px-1.5 rounded-full bg-[#C85A32] text-[#FAF6F0] font-bold text-[10px] leading-none'
        : 'admin-pill-badge hidden';
    }
    if (menuAlertsBadge) {
      menuAlertsBadge.textContent = count;
      menuAlertsBadge.className = count > 0
        ? 'admin-pill-badge min-w-[20px] h-[18px] px-1.5 rounded-full bg-[#C85A32] text-[#FAF6F0] font-bold text-[10px] leading-none'
        : 'admin-pill-badge hidden';
    }
  }

  // Delayed Fee Records live terracotta badge (active/continuing students with >= 1 unpaid month)
  const delayedBadge = document.getElementById('admin-tab-delayed-badge');
  if (delayedBadge && typeof getDelayedFeeRecordsData === 'function') {
    const delayedData = getDelayedFeeRecordsData();
    const delayedCount = delayedData ? delayedData.delayedCount : 0;
    if (delayedCount > 0) {
      delayedBadge.textContent = delayedCount;
      delayedBadge.classList.remove('hidden');
    } else {
      delayedBadge.classList.add('hidden');
    }
  }

  // Enrollment requests badge
  const enrollmentBadge = document.getElementById('admin-tab-enrollment-badge');
  if (enrollmentBadge && window.SSCStore) {
    const unreadEnrollments = typeof window.SSCStore.getPendingEnrollmentsCount === 'function'
      ? window.SSCStore.getPendingEnrollmentsCount()
      : (window.SSCStore.getEnrollments ? window.SSCStore.getEnrollments().filter(e => e.status === 'pending').length : 0);
    if (unreadEnrollments > 0) {
      enrollmentBadge.textContent = unreadEnrollments;
      enrollmentBadge.classList.remove('hidden');
    } else {
      enrollmentBadge.classList.add('hidden');
    }
  }

  // Recycle Bin badge
  const binCount = window.SSCStore ? (typeof window.SSCStore.getRecycleBinCount === 'function' ? window.SSCStore.getRecycleBinCount() : 0) : 0;
  const headerBinBadge = document.getElementById('admin-recycle-bin-badge');
  const tabBinBadge = document.getElementById('admin-tab-recycle-badge');
  const menuBinBadge = document.getElementById('admin-menu-recycle-badge');

  if (headerBinBadge) {
    headerBinBadge.textContent = binCount;
    headerBinBadge.className = binCount > 0
      ? 'admin-pill-badge absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5C3D2E] text-[#FAF6F0] font-bold text-[10px] leading-none ring-2 ring-white'
      : 'admin-pill-badge hidden';
  }
  if (tabBinBadge) {
    tabBinBadge.textContent = binCount;
    tabBinBadge.className = binCount > 0
      ? 'admin-pill-badge min-w-[20px] h-[18px] px-1.5 rounded-full bg-[#5C3D2E] text-[#FAF6F0] font-bold text-[10px] leading-none'
      : 'admin-pill-badge hidden';
  }
  if (menuBinBadge) {
    menuBinBadge.textContent = binCount;
    menuBinBadge.className = binCount > 0
      ? 'admin-pill-badge min-w-[20px] h-[18px] px-1.5 rounded-full bg-[#5C3D2E] text-[#FAF6F0] font-bold text-[10px] leading-none'
      : 'admin-pill-badge hidden';
  }
}

// ==========================================================================
// MAIN CONTENT RENDER DISPATCHER
// ==========================================================================
function renderAdminTabContent() {
  const container = document.getElementById('admin-tab-content-area');
  if (!container) return;

  switch (currentAdminTab) {
    case 'overview':
      renderOverviewTab(container);
      break;
    case 'students':
      renderStudentsManagementTab(container);
      break;
    case 'fees':
      renderFeesManagementTab(container);
      break;
    case 'delayed':
      renderDelayedFeeRecordsTab(container);
      break;
    case 'books':
      renderBooksManagementTab(container);
      break;
    case 'classes':
      renderClassesManagementTab(container);
      break;
    case 'enrollments':
      renderEnrollmentsTab(container);
      break;
    case 'staff':
      renderStaffManagementTab(container);
      break;
    case 'notifications':
      renderNotificationsTab(container);
      break;
    case 'recyclebin':
      renderRecycleBinTab(container);
      break;
    case 'settings':
      renderSettingsTab(container);
      break;
    default:
      renderOverviewTab(container);
  }
}

// ==========================================================================
// 1. OVERVIEW TAB (Real-Time Reactive Metrics)
// ==========================================================================
function renderOverviewTab(container) {
  const overview = window.SSCStore ? window.SSCStore.getOverviewMetrics() : {
    activeStudents: 0,
    totalCollectedFees: 0,
    pendingEnrollments: 0,
    booksCatalogCount: 0,
    classesCount: 0
  };

  const enrollments = window.SSCStore ? window.SSCStore.getEnrollments() : [];


  container.innerHTML = `
    <div class="space-y-6">
      <!-- Welcome Banner -->
      <div class="bg-gradient-to-r from-[#2B1E16] to-[#453022] rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-md">
        <div>
          <span class="text-xs uppercase tracking-widest text-[#D4A373] font-semibold">SSC Center Operations</span>
          <h3 class="font-serif text-2xl sm:text-3xl font-bold mt-1">Tuition Management Portal</h3>
          <p class="text-xs sm:text-sm text-[#D8C7B5] mt-1 max-w-xl">
            Real-time management of student enrollment, fee ledger, books catalog, and academic programs for LKG through Class 10.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button onclick="openAddStudentModal()" class="px-4 py-2.5 btn-3d-amber text-brand-dark rounded-xl font-bold text-xs flex items-center gap-1.5">
            <span>+ Add Student</span>
          </button>
          <button onclick="openRecordPaymentModal()" class="px-4 py-2.5 btn-3d-emerald text-white rounded-xl font-semibold text-xs flex items-center gap-1.5">
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      <!-- Quick Metrics Grid -->
      <div class="admin-stats-grid" style="display: grid !important; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)) !important; gap: 16px !important; width: 100% !important; margin-bottom: 1.5rem !important;">
        <!-- Students -->
        <div class="admin-stat-card-3d cursor-pointer" onclick="switchAdminTab('students')"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(0,0,0,0.16) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #6B7280 !important; text-transform: uppercase !important; line-height: 1.2 !important;">Active Students</span>
            <div class="admin-stat-icon-3d bg-pink-50 text-pink-700" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('gradCap', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #111827 !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">${overview.activeStudents}</div>
          <div class="admin-stat-subtitle text-emerald" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #059669 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">LKG to Class 10 enrolled</div>
        </div>

        <!-- Pending Enrollments -->
        <div class="admin-stat-card-3d cursor-pointer" onclick="switchAdminTab('enrollments')"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(0,0,0,0.16) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #6B7280 !important; text-transform: uppercase !important; line-height: 1.2 !important;">Pending Enrollments</span>
            <div class="admin-stat-icon-3d bg-amber-50 text-amber-700" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('clipboard', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #92400E !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">${overview.pendingEnrollments}</div>
          <div class="admin-stat-subtitle text-amber" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #B45309 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">Applications awaiting review</div>
        </div>

        <!-- Revenue Collected -->
        <div class="admin-stat-card-3d cursor-pointer" onclick="switchAdminTab('fees')"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(0,0,0,0.16) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #6B7280 !important; text-transform: uppercase !important; line-height: 1.2 !important;">Fee Collections</span>
            <div class="admin-stat-icon-3d bg-emerald-50 text-emerald-700" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('ledger', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #047857 !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">₹${overview.totalCollectedFees.toLocaleString()}</div>
          <div class="admin-stat-subtitle text-muted" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #6B7280 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">Verified receipts in ledger</div>
        </div>

        <!-- Books Catalog -->
        <div class="admin-stat-card-3d cursor-pointer" onclick="switchAdminTab('books')"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(0,0,0,0.16) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #6B7280 !important; text-transform: uppercase !important; line-height: 1.2 !important;">Books Catalog</span>
            <div class="admin-stat-icon-3d bg-blue-50 text-blue-700" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('book', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #111827 !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">${overview.booksCatalogCount}</div>
          <div class="admin-stat-subtitle text-muted" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #6B7280 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">${overview.classesCount} active tuition grades</div>
        </div>
      </div>

      <!-- Recycle Bin Notice (if items exist) -->
      ${overview.recycleBinCount > 0 ? `
        <div class="bg-[#FAF6EE] border border-[#E8DEC8] rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
          <div class="flex items-center gap-2.5 text-brand-dark">
            <span class="text-[#5C3D2E] inline-flex items-center">${window.sscIcon('trash', 'w-4 h-4')}</span>
            <span><strong>Recycle Bin:</strong> You have <strong>${overview.recycleBinCount}</strong> deleted item(s) in the trash.</span>
          </div>
          <button onclick="switchAdminTab('recyclebin')" class="px-3.5 py-1.5 rounded-xl bg-brand-dark hover:bg-black text-white font-semibold transition shrink-0">
            Open Recycle Bin →
          </button>
        </div>
      ` : ''}

<!-- Recent Applications Preview -->
      <div class="bg-white rounded-3xl p-6 border border-[#ECE2D2] shadow-xs">
        <div class="flex items-center justify-between mb-4 pb-3 border-b border-[#F4ECE1]">
          <div>
            <h4 class="font-serif font-bold text-lg text-brand-dark">Recent Online Enrollment Applications</h4>
            <p class="text-xs text-brand-muted">Applications submitted via website form</p>
          </div>
          <button onclick="switchAdminTab('enrollments')" class="text-xs font-bold text-brand-dark hover:underline">
            View All (${enrollments.length}) →
          </button>
        </div>

        <div class="overflow-x-auto" style="-webkit-overflow-scrolling: touch; width: 100%; display: block;">
          <table class="w-full text-left text-xs" style="min-width: 650px;">
            <thead>
              <tr class="text-brand-muted uppercase tracking-wider border-b border-[#F0E8DC]">
                <th class="py-2.5 px-3 whitespace-nowrap">Req ID</th>
                <th class="py-2.5 px-3 whitespace-nowrap">Student Name</th>
                <th class="py-2.5 px-3 whitespace-nowrap">Requested Class</th>
                <th class="py-2.5 px-3 whitespace-nowrap">Parent & Phone</th>
                <th class="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th class="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#F7F2EB]">
              ${enrollments.length === 0 ? `
                <tr><td colspan="6" class="text-center py-6 text-brand-muted">No online enrollment applications submitted yet.</td></tr>
              ` : enrollments.slice(0, 4).map(e => `
                <tr class="hover:bg-[#FAF7F2] transition">
                  <td class="py-3 px-3 font-mono text-[11px] font-semibold text-brand-dark whitespace-nowrap">${e.requestId}</td>
                  <td class="py-3 px-3 font-bold text-brand-dark whitespace-nowrap">${e.studentName}</td>
                  <td class="py-3 px-3 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full bg-stone-100 font-semibold">${e.requestedClass}</span></td>
                  <td class="py-3 px-3 text-brand-muted whitespace-nowrap">${e.parentName || 'Parent'} • ${e.phone}</td>
                  <td class="py-3 px-3 whitespace-nowrap">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      e.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                      e.status === 'contacted' ? 'bg-blue-100 text-blue-800' :
                      e.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }">${e.status.toUpperCase()}</span>
                  </td>
                  <td class="py-3 px-3 text-right whitespace-nowrap">
                    <button onclick="reviewEnrollmentModal('${e.requestId}')" class="px-3 py-1 rounded-lg bg-brand-dark hover:bg-black text-white text-[11px] font-semibold transition">
                      Review
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ==========================================================================
// 2. STUDENTS MANAGEMENT TAB (Real-time Class Pills & CRUD)
// ==========================================================================
function renderStudentsManagementTab(container) {
  const allStudents = window.SSCStore ? window.SSCStore.getStudents() : [];
  const classCounts = window.SSCStore ? window.SSCStore.getClassStudentCounts() : {};

  const continuingCount = allStudents.filter(s => s.status !== 'discontinued' && s.status !== 'inactive').length;
  const discontinuedCount = allStudents.filter(s => s.status === 'discontinued' || s.status === 'inactive').length;

  const filtered = allStudents.filter(s => {
    const matchSearch = !adminStudentSearch ||
      s.name.toLowerCase().includes(adminStudentSearch) ||
      (s.phone && s.phone.includes(adminStudentSearch)) ||
      (s.school && s.school.toLowerCase().includes(adminStudentSearch));
    const matchClass = adminStudentClassFilter === 'all' || s.class === adminStudentClassFilter;
    const isDisc = s.status === 'discontinued' || s.status === 'inactive';
    const matchStatus = adminStudentStatusFilter === 'all' ||
      (adminStudentStatusFilter === 'continuing' && !isDisc) ||
      (adminStudentStatusFilter === 'discontinued' && isDisc);
    return matchSearch && matchClass && matchStatus;
  });

  const classList = ['Total', 'LKG', 'UKG', '1st Class', '2nd Class', '3rd Class', '4th Class', '5th Class', '6th Class', '7th Class', '8th Class', '9th Class', '10th Class'];

  container.innerHTML = `
    <div class="space-y-6">
      <!-- Header & Action Row -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark">Student Directory & Profiles</h3>
          <p class="text-xs text-brand-muted">Managing ${allStudents.length} registered students (${continuingCount} Continuing, ${discontinuedCount} Discontinued).</p>
        </div>
        <button onclick="openAddStudentModal()" class="px-5 py-2.5 rounded-xl bg-brand-dark hover:bg-black text-white text-xs font-bold shadow-sm transition flex items-center gap-2 self-start">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>
          <span>Add New Student</span>
        </button>
      </div>

      <!-- Top Class Count Summary Cards (Click to Filter) -->
      <div class="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        ${classList.map(cls => {
          const count = classCounts[cls] || 0;
          const isSelected = (cls === 'Total' && adminStudentClassFilter === 'all') || (adminStudentClassFilter === cls);
          return `
            <button onclick="handleAdminStudentClassFilter('${cls === 'Total' ? 'all' : cls}')"
                    class="px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-2 border ${
                      isSelected
                        ? 'bg-brand-dark text-white border-brand-dark shadow-xs'
                        : 'bg-white hover:bg-[#FAF7F2] text-brand-dark border-[#ECE2D2]'
                    }">
              <span>${cls}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isSelected ? 'bg-amber-400 text-brand-dark' : 'bg-stone-100 text-stone-700'}">${count}</span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Filters Bar (Search, Class, Status, and Sort Order) -->
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white p-4 rounded-2xl border border-[#ECE2D2] shadow-xs">
        <div class="sm:col-span-4 relative">
          <input type="text" id="admin-student-search-input" value="${adminStudentSearch}"
                 placeholder="Search student by name, phone number, or school..."
                 class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DED4C7] bg-[#FAF8F5] text-xs text-brand-dark focus:bg-white"
                 oninput="handleAdminStudentSearch(this.value)">
          <svg class="w-4 h-4 text-brand-muted absolute left-3.5 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>
        </div>
        <div class="sm:col-span-3">
          <select class="w-full px-3 py-2.5 rounded-xl border border-[#DED4C7] bg-[#FAF8F5] text-xs text-brand-dark font-medium cursor-pointer"
                  onchange="handleAdminStudentClassFilter(this.value)">
            <option value="all" ${adminStudentClassFilter === 'all' ? 'selected' : ''}>All Classes (LKG - 10th)</option>
            ${['LKG', 'UKG', '1st Class', '2nd Class', '3rd Class', '4th Class', '5th Class', '6th Class', '7th Class', '8th Class', '9th Class', '10th Class'].map(c => `
              <option value="${c}" ${adminStudentClassFilter === c ? 'selected' : ''}>${c}</option>
            `).join('')}
          </select>
        </div>
        <div class="sm:col-span-2">
          <select class="w-full px-3 py-2.5 rounded-xl border border-[#DED4C7] bg-[#FAF8F5] text-xs text-brand-dark font-medium cursor-pointer"
                  onchange="handleAdminStudentStatusFilter(this.value)">
            <option value="all" ${adminStudentStatusFilter === 'all' ? 'selected' : ''}>All Status (${allStudents.length})</option>
            <option value="continuing" ${adminStudentStatusFilter === 'continuing' ? 'selected' : ''}>Continuing (${continuingCount})</option>
            <option value="discontinued" ${adminStudentStatusFilter === 'discontinued' ? 'selected' : ''}>Discontinued (${discontinuedCount})</option>
          </select>
        </div>
        <div class="sm:col-span-3">
          <select class="w-full px-3 py-2.5 rounded-xl border border-[#DED4C7] bg-[#FAF8F5] text-xs text-brand-dark font-medium cursor-pointer"
                  onchange="handleAdminStudentSortChange(this.value)">
            <option value="class-asc" ${adminStudentSort === 'class-asc' ? 'selected' : ''}>Class: Lower to Higher (LKG → 10th)</option>
            <option value="class-desc" ${adminStudentSort === 'class-desc' ? 'selected' : ''}>Class: Higher to Lower (10th → LKG)</option>
            <option value="name-asc" ${adminStudentSort === 'name-asc' ? 'selected' : ''}>Name: A → Z</option>
            <option value="roll-asc" ${adminStudentSort === 'roll-asc' ? 'selected' : ''}>Roll No: Ascending</option>
          </select>
        </div>
      </div>

      <!-- Students Table -->
      <div class="bg-white rounded-3xl border border-[#ECE2D2] overflow-hidden shadow-xs">
        <div class="overflow-x-auto" style="-webkit-overflow-scrolling: touch; width: 100%; display: block;">
          <table class="w-full text-left text-xs" style="min-width: 880px;">
            <thead class="bg-[#FAF6EE] text-brand-muted uppercase tracking-wider border-b border-[#ECE2D2]">
              <tr>
                <th class="py-3 px-4 whitespace-nowrap">Roll / ID</th>
                <th class="py-3 px-4 whitespace-nowrap">Student Name</th>
                <th class="py-3 px-4 cursor-pointer select-none hover:text-brand-dark transition whitespace-nowrap" onclick="toggleAdminStudentClassSort()" title="Click to sort by Class (LKG → 10th / 10th → LKG)">
                  Class <span class="text-[10px]">${adminStudentSort === 'class-desc' ? '▼' : adminStudentSort === 'class-asc' ? '▲' : '↕'}</span>
                </th>
                <th class="py-3 px-4 whitespace-nowrap">Status</th>
                <th class="py-3 px-4 whitespace-nowrap">Parent & Contact</th>
                <th class="py-3 px-4 whitespace-nowrap">School</th>
                <th class="py-3 px-4 whitespace-nowrap">Joining Date</th>
                <th class="py-3 px-4 whitespace-nowrap">Monthly Fee</th>
                <th class="py-3 px-4 whitespace-nowrap">Current Month Fee</th>
                <th class="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#F4ECE1]">
              ${(() => {
                const sortFn = window.sortStudentList || function(l) { return l; };
                const sorted = sortFn(filtered, adminStudentSort);
                return sorted.length === 0 ? `
                  <tr><td colspan="10" class="text-center py-8 text-brand-muted">No student records found matching filter.</td></tr>
                ` : sorted.map(s => {
                const isDisc = s.status === 'discontinued' || s.status === 'inactive';
                const monthFee = window.SSCStore.getStudentMonthFee(s.id, window.currentLedgerYear || 2026, window.currentLedgerMonth || (new Date().getMonth() + 1));
                const parentName = s.parentName || s.fatherName || 'Parent';
                const phone = s.phone || '—';
                const cleanPhone = String(phone).replace(/[^\d+]/g, '');
                const escapedParentName = String(parentName).replace(/'/g, "\\'").replace(/"/g, '&quot;');
                
                const statusBadge = isDisc
                  ? `<span class="badge-3d-capsule bg-stone-100 text-stone-600 border border-stone-300 text-[10px]">Discontinued (No Dues)</span>`
                  : !monthFee
                  ? `<span class="badge-3d-capsule bg-stone-100 text-stone-600 text-[10px]">Upcoming</span>`
                  : monthFee.status === 'Full Paid'
                  ? `<span class="badge-3d-capsule badge-3d-paid text-[10px] inline-flex items-center gap-1">${window.sscIcon('check', 'w-3 h-3')}<span>Full Paid</span></span>`
                  : monthFee.status === 'Half Paid'
                  ? `<span class="badge-3d-capsule badge-3d-half text-[10px] inline-flex items-center gap-1">${window.sscIcon('clock', 'w-3 h-3')}<span>Half Paid (Due: ₹${monthFee.balance})</span></span>`
                  : `<span class="badge-3d-capsule badge-3d-unpaid text-[10px] inline-flex items-center gap-1">${window.sscIcon('hourglass', 'w-3 h-3')}<span>Pending (Due: ₹${monthFee.balance})</span></span>`;

                return `
                  <tr class="row-float-3d hover:bg-[#FAF7F2] transition ${isDisc ? 'opacity-75 bg-stone-50/60' : ''}">
                    <td class="py-3.5 px-4 font-mono text-[11px] font-bold text-brand-muted whitespace-nowrap">${s.rollNo || 'SSC-' + s.id}</td>
                    <td class="py-3.5 px-4 font-bold text-brand-dark whitespace-nowrap">${s.name}</td>
                    <td class="py-3.5 px-4 whitespace-nowrap"><span class="badge-3d-inset text-[10px] font-bold px-2 py-0.5 rounded text-brand-dark">${s.class}</span></td>
                    <td class="py-3.5 px-4 whitespace-nowrap">
                      ${isDisc ? `
                        <button onclick="toggleAdminStudentStatus(${s.id})"
                                title="Click to mark as Continuing"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 transition cursor-pointer">
                          <span class="w-2 h-2 rounded-full bg-rose-500"></span>
                          Discontinued
                        </button>
                      ` : `
                        <button onclick="toggleAdminStudentStatus(${s.id})"
                                title="Click to mark as Discontinued"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition cursor-pointer">
                          <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                          Continuing
                        </button>
                      `}
                    </td>
                    <td class="parent-contact-cell py-3.5 px-4 text-brand-dark whitespace-nowrap"
                        onclick="copyParentContact('${cleanPhone}', '${escapedParentName}', event)"
                        title="Click to copy contact number (${cleanPhone})">
                      <div class="parent-contact-default">
                        <div class="font-bold text-xs text-brand-dark">${parentName}</div>
                        <div class="text-brand-muted font-mono text-[11px] flex items-center gap-1">
                          <span class="text-stone-400 inline-flex items-center">${window.sscIcon('phone', 'w-3 h-3')}</span>
                          <span>${phone}</span>
                        </div>
                      </div>
                      <!-- Crisp Elevated Hover-Zoom Floating Card -->
                      <div class="parent-contact-preview-card" onclick="copyParentContact('${cleanPhone}', '${escapedParentName}', event)">
                        <div class="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-[#EADBCE]/70">
                          <span class="text-[10px] font-bold uppercase tracking-wider text-amber-950 bg-amber-100/90 border border-amber-200/80 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                            ${window.sscIcon('users', 'w-3 h-3 text-[#5C3D2E]')}
                            <span>Parent / Guardian</span>
                          </span>
                          <span class="copy-hint-pill text-[10px] font-bold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200/80 transition-colors inline-flex items-center gap-1">
                            ${window.sscIcon('copy', 'w-3 h-3')}
                            <span>Click to Copy</span>
                          </span>
                        </div>
                        <div class="parent-name-title text-[15px] sm:text-[16px] font-bold text-brand-dark leading-snug">
                          ${parentName}
                        </div>
                        <div class="mt-1.5 flex items-center gap-2">
                          <span class="text-emerald-700 inline-flex items-center">${window.sscIcon('phone', 'w-3.5 h-3.5')}</span>
                          <span class="parent-phone-title font-mono text-[18px] sm:text-[20px] font-extrabold text-emerald-900 tracking-wider">
                            ${cleanPhone || phone}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td class="py-3.5 px-4 text-brand-muted max-w-[150px] truncate whitespace-nowrap">${s.school || '—'}</td>
                    <td class="py-3.5 px-4 font-mono text-brand-muted whitespace-nowrap">${s.joiningDate || '—'}</td>
                    <td class="py-3.5 px-4 font-semibold text-brand-dark whitespace-nowrap">${isDisc ? '—' : '₹' + s.monthlyFee}</td>
                    <td class="py-3.5 px-4 whitespace-nowrap">${statusBadge}</td>
                    <td class="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                      <button onclick="openStudentModal(${s.id})" title="Fee History" class="btn-3d-tactile-sm p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#5C3D2E] inline-flex items-center justify-center">
                        ${window.sscIcon('clipboard', 'w-3.5 h-3.5')}
                      </button>
                      <button onclick="openEditStudentModal(${s.id})" title="Edit Details" class="btn-3d-tactile-sm p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-[#5C3D2E] inline-flex items-center justify-center">
                        ${window.sscIcon('pencil', 'w-3.5 h-3.5')}
                      </button>
                      <button onclick="confirmDeleteStudentPrompt(${s.id}, '${s.name}')" title="Delete Student" class="btn-3d-tactile-sm p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 inline-flex items-center justify-center">
                        ${window.sscIcon('trash', 'w-3.5 h-3.5')}
                      </button>
                    </td>
                  </tr>
                `;
              }).join('');
              })()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function handleAdminStudentSearch(val) {
  adminStudentSearch = val.toLowerCase().trim();
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderStudentsManagementTab(container);
}

function handleAdminStudentClassFilter(val) {
  adminStudentClassFilter = val;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderStudentsManagementTab(container);
}

function handleAdminStudentStatusFilter(val) {
  adminStudentStatusFilter = val;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderStudentsManagementTab(container);
}

window.handleAdminStudentStatusFilter = handleAdminStudentStatusFilter;

// ==========================================================================
// 3. MONTH-WISE FEE LEDGER TAB (Jan to Dec Tabs, Auto Due Dates, Receipts)
// ==========================================================================
function formatCompactLedgerDate(dateVal) {
  if (!dateVal || dateVal === '—' || dateVal === '-' || dateVal === 'null' || dateVal === 'undefined') return '—';
  const str = String(dateVal).trim();
  if (!str) return '—';

  // Handle ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const parts = str.slice(0, 10).split('-');
    const y = parts[0];
    const m = parseInt(parts[1], 10);
    const d = parts[2];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mStr = months[m - 1] || '';
    return `${d} ${mStr} ${y.slice(-2)}`;
  }

  // Handle DD MMM YYYY (e.g. "06 Nov 2026", "18 June 2026")
  const m = str.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
  if (m) {
    const day = m[1].padStart(2, '0');
    const mon = m[2].slice(0, 3);
    const yr = m[3].slice(-2);
    return `${day} ${mon} ${yr}`;
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY
  const m2 = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m2) {
    const day = m2[1].padStart(2, '0');
    const mNum = parseInt(m2[2], 10);
    const yr = m2[3].slice(-2);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${day} ${months[mNum - 1] || m2[2]} ${yr}`;
  }

  return str;
}

function renderFeesManagementTab(container) {
  const year = window.currentLedgerYear || 2026;
  const month = window.currentLedgerMonth || (new Date().getMonth() + 1);
  const availableYears = getAvailableLedgerYears();

  const monthNames = [
    { num: 1, short: 'Jan', full: 'January' },
    { num: 2, short: 'Feb', full: 'February' },
    { num: 3, short: 'Mar', full: 'March' },
    { num: 4, short: 'Apr', full: 'April' },
    { num: 5, short: 'May', full: 'May' },
    { num: 6, short: 'Jun', full: 'June' },
    { num: 7, short: 'Jul', full: 'July' },
    { num: 8, short: 'Aug', full: 'August' },
    { num: 9, short: 'Sep', full: 'September' },
    { num: 10, short: 'Oct', full: 'October' },
    { num: 11, short: 'Nov', full: 'November' },
    { num: 12, short: 'Dec', full: 'December' }
  ];

  const ledgerData = window.SSCStore ? window.SSCStore.getMonthLedger(year, month) : {
    summary: { totalStudents: 0, expectedFee: 0, collectedFee: 0, pendingFee: 0, fullPaidCount: 0, halfPaidCount: 0, pendingCount: 0, discontinuedCount: 0 },
    rows: []
  };

  const { summary, rows } = ledgerData;
  const currentMonthName = monthNames[month - 1].full;
  const collectionRate = summary.expectedFee > 0 ? Math.round((summary.collectedFee / summary.expectedFee) * 100) : 0;

  // Filter rows by ledger status filter (Exclude Discontinued, Not Joined, and Excused / Waived from Pending)
  const isPendingFeeRow = (r) => {
    const isDisc = r.status === 'Discontinued' || r.isDiscontinued;
    const isNotJoined = r.status === 'Not Joined' || r.isNotJoined;
    const isExcused = r.status === 'Excused' || r.isWaived;
    if (isDisc || isNotJoined || isExcused) return false;
    const st = (r.status || '').toLowerCase().trim();
    if (st === 'full paid' || st === 'paid' || st === 'cleared') return false;
    return st === 'pending' || st === 'half paid' || st === 'partial' || r.balance > 0;
  };

  const notJoinedCount = rows.filter(r => r.status === 'Not Joined' || r.isNotJoined).length;
  const discontinuedCount = rows.filter(r => r.status === 'Discontinued' || r.isDiscontinued).length;
  const excusedCount = rows.filter(r => r.status === 'Excused' || r.isWaived).length;
  const continuingCount = rows.filter(r => r.status !== 'Discontinued' && !r.isDiscontinued && r.status !== 'Not Joined' && !r.isNotJoined && r.status !== 'Excused' && !r.isWaived).length;
  const feePendingCount = rows.filter(isPendingFeeRow).length;

  const displayRows = rows.filter(r => {
    const isDisc = r.status === 'Discontinued' || r.isDiscontinued;
    const isNotJoined = r.status === 'Not Joined' || r.isNotJoined;
    const isExcused = r.status === 'Excused' || r.isWaived;
    if (adminLedgerStatusFilter === 'fee_pending') return isPendingFeeRow(r);
    if (adminLedgerStatusFilter === 'excused') return isExcused;
    if (adminLedgerStatusFilter === 'continuing') return !isDisc && !isNotJoined;
    if (adminLedgerStatusFilter === 'not_joined') return isNotJoined;
    if (adminLedgerStatusFilter === 'discontinued') return isDisc;
    return true;
  });

  container.innerHTML = `
    <div class="space-y-6">
      <!-- Title & Year / Status Switcher Row -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark">Month-Wise Tuition Fee Ledger</h3>
          <p class="text-xs text-brand-muted">Automated due dates, manual payment tracking, and Continue/Discontinue student status controls.</p>
        </div>
        <div class="flex items-center gap-3 flex-wrap">
          <!-- Status Filter -->
          <div class="flex items-center gap-1.5 bg-white border border-[#DED4C7] rounded-xl px-3 py-1.5">
            <span class="text-xs font-semibold text-brand-muted">Status:</span>
            <select onchange="changeLedgerStatusFilter(this.value)" class="text-xs font-bold text-brand-dark bg-transparent outline-none cursor-pointer">
              <option value="all" ${adminLedgerStatusFilter === 'all' ? 'selected' : ''}>All (${rows.length})</option>
              <option value="fee_pending" ${adminLedgerStatusFilter === 'fee_pending' ? 'selected' : ''}>Pending Fee Only (${feePendingCount})</option>
              ${excusedCount > 0 ? `<option value="excused" ${adminLedgerStatusFilter === 'excused' ? 'selected' : ''}>Excused / Waived (${excusedCount})</option>` : ''}
              <option value="continuing" ${adminLedgerStatusFilter === 'continuing' ? 'selected' : ''}>Continuing (${continuingCount})</option>
              ${notJoinedCount > 0 ? `<option value="not_joined" ${adminLedgerStatusFilter === 'not_joined' ? 'selected' : ''}>Not Joined (${notJoinedCount})</option>` : ''}
              <option value="discontinued" ${adminLedgerStatusFilter === 'discontinued' ? 'selected' : ''}>Discontinued (${discontinuedCount})</option>
            </select>
          </div>

          <!-- Sort Order -->
          <div class="flex items-center gap-1.5 bg-white border border-[#DED4C7] rounded-xl px-3 py-1.5">
            <span class="text-xs font-semibold text-brand-muted">Sort:</span>
            <select onchange="changeLedgerSort(this.value)" class="text-xs font-bold text-brand-dark bg-transparent outline-none cursor-pointer">
              <option value="class-asc" ${adminLedgerSort === 'class-asc' ? 'selected' : ''}>Class: Lower to Higher (LKG → 10th)</option>
              <option value="class-desc" ${adminLedgerSort === 'class-desc' ? 'selected' : ''}>Class: Higher to Lower (10th → LKG)</option>
              <option value="name-asc" ${adminLedgerSort === 'name-asc' ? 'selected' : ''}>Name: A → Z</option>
              <option value="roll-asc" ${adminLedgerSort === 'roll-asc' ? 'selected' : ''}>Roll No: Ascending</option>
              <option value="pending_first" ${adminLedgerSort === 'pending_first' ? 'selected' : ''}>Fee Status: Pending First</option>
            </select>
          </div>

          <!-- Year Selector -->
          <div class="flex items-center gap-1.5 bg-white border border-[#DED4C7] rounded-xl px-3 py-1.5">
            <span class="text-xs font-semibold text-brand-muted">Year:</span>
            <select id="admin-ledger-year-select" onchange="changeLedgerYear(this.value)" class="text-xs font-bold text-brand-dark bg-transparent outline-none cursor-pointer">
              ${availableYears.map(y => `
                <option value="${y}" ${year === y ? 'selected' : ''}>${y}</option>
              `).join('')}
              <option value="__custom__" class="font-bold text-emerald-700 bg-emerald-50">+ Custom Year...</option>
            </select>
          </div>

          <button onclick="openRecordPaymentModal(null, ${year}, ${month})" class="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5">
            <span>+ Record Fee Payment</span>
          </button>
        </div>
      </div>

      <!-- 12 Month Tabs (Jan to Dec) -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">
        ${monthNames.map(m => {
          const isCurrent = m.num === month;
          return `
            <button onclick="changeLedgerMonth(${m.num})"
                    class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
                      isCurrent
                        ? 'bg-brand-dark text-white border-brand-dark shadow-sm'
                        : 'bg-white hover:bg-[#FAF7F2] text-brand-dark border-[#ECE2D2]'
                    }">
              <span>${m.short} ${year}</span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Month Summary Cards Grid -->
      <div class="admin-stats-grid" style="display: grid !important; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)) !important; gap: 16px !important; width: 100% !important; margin-bottom: 1.5rem !important;">
        <div class="admin-stat-card-3d"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(0,0,0,0.16) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #6B7280 !important; text-transform: uppercase !important; line-height: 1.2 !important;">Expected Fee (${currentMonthName})</span>
            <div class="admin-stat-icon-3d bg-stone-100 text-[#5C3D2E]" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('calendar', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #111827 !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">₹${summary.expectedFee.toLocaleString()}</div>
          <div class="admin-stat-subtitle text-muted" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #6B7280 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">${continuingCount} Continuing eligible students</div>
        </div>

        <div class="admin-stat-card-3d"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(0,0,0,0.16) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #047857 !important; text-transform: uppercase !important; line-height: 1.2 !important;">Collected Amount</span>
            <div class="admin-stat-icon-3d bg-emerald-50 text-emerald-700" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('rupee', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #047857 !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">₹${summary.collectedFee.toLocaleString()}</div>
          <div class="admin-stat-subtitle text-emerald" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #059669 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">Full: ${summary.fullPaidCount} • Partial: ${summary.halfPaidCount}</div>
        </div>

        <div class="admin-stat-card-3d"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(0,0,0,0.16) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #B91C1C !important; text-transform: uppercase !important; line-height: 1.2 !important;">Pending Balance</span>
            <div class="admin-stat-icon-3d bg-red-50 text-[#C85A32]" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('alert', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #B91C1C !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">₹${summary.pendingFee.toLocaleString()}</div>
          <div class="admin-stat-subtitle text-red" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #DC2626 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">Pending: ${summary.pendingCount} students</div>
        </div>

        <div class="admin-stat-card-3d"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(0,0,0,0.16) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #6B7280 !important; text-transform: uppercase !important; line-height: 1.2 !important;">Collection Progress</span>
            <div class="admin-stat-icon-3d bg-indigo-50 text-indigo-700" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('chart', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #111827 !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">${collectionRate}%</div>
          <div style="margin-left: 0 !important; padding-left: 4px !important;">
            <div class="admin-stat-subtitle text-muted" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #6B7280 !important; line-height: 1.35 !important; margin-bottom: 6px !important;">${notJoinedCount > 0 ? notJoinedCount + ' Not Joined • ' : ''}${excusedCount > 0 ? excusedCount + ' Excused • ' : ''}${discontinuedCount > 0 ? discontinuedCount + ' Discontinued (No Dues)' : 'Monthly billing cycle'}</div>
            <div class="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
              <div class="bg-emerald-600 h-full rounded-full transition-all" style="width: ${collectionRate}%"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Month Ledger Table -->
      <div class="bg-white rounded-3xl border border-[#ECE2D2] overflow-hidden shadow-xs">
        <div class="fee-ledger-scroll-wrapper overflow-x-auto" style="-webkit-overflow-scrolling: touch; width: 100%; display: block;">
          <table class="fee-ledger-table w-full text-left">
            <thead class="bg-[#FAF6EE] text-brand-muted uppercase tracking-wider border-b border-[#ECE2D2]">
              <tr>
                <th class="py-3 px-3 text-[11.5px] whitespace-nowrap">Student Name & Status</th>
                <th class="py-3 px-2.5 text-[11.5px] cursor-pointer select-none hover:text-brand-dark transition whitespace-nowrap" onclick="toggleLedgerClassSort()" title="Click to sort by Class (LKG → 10th / 10th → LKG)">
                  Class <span class="text-[10px]">${adminLedgerSort === 'class-desc' ? '▼' : adminLedgerSort === 'class-asc' ? '▲' : '↕'}</span>
                </th>
                <th class="py-3 px-2.5 text-[11.5px] whitespace-nowrap">Monthly Fee</th>
                <th class="py-3 px-2.5 text-[11.5px] whitespace-nowrap">Due Date</th>
                <th class="py-3 px-2.5 text-[11.5px] whitespace-nowrap">Paid Date</th>
                <th class="py-3 px-2.5 text-[11.5px] whitespace-nowrap">Paid / Due</th>
                <th class="py-3 px-2.5 text-[11.5px] whitespace-nowrap">Attendance &amp; Rule</th>
                <th class="py-3 px-2.5 text-[11.5px] whitespace-nowrap">Fee Status</th>
                <th class="py-3 px-3 text-right text-[11.5px] whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#F4ECE1]">
              ${(() => {
                const sortFn = window.sortStudentList || function(l) { return l; };
                const sortedRows = sortFn(displayRows, adminLedgerSort);
                return sortedRows.length === 0 ? `
                  <tr><td colspan="9" class="text-center py-8 text-brand-muted">No student fee records found for ${currentMonthName} ${year}.</td></tr>
                ` : sortedRows.map(r => {
                const isDisc = r.status === 'Discontinued' || r.isDiscontinued;
                const isNotJoined = r.status === 'Not Joined' || r.isNotJoined;
                const isExcused = r.status === 'Excused' || r.isWaived;
                const hasAtt = r.attendancePct !== null && r.attendancePct !== undefined && r.attendancePct !== '';
                const attLabel = hasAtt ? ` • ${r.attendancePct}%` : '';

                const statusBadge = isDisc
                  ? `<span class="badge-3d-capsule bg-stone-100 text-stone-600 border border-stone-300 text-[11px] px-2.5 py-1">Discontinued</span>`
                  : isNotJoined
                  ? `<span class="badge-3d-capsule bg-stone-100 text-stone-500 border border-stone-300 text-[11px] px-2.5 py-1">Not Joined</span>`
                  : isExcused
                  ? `<span class="badge-3d-capsule bg-stone-100 text-stone-700 border border-stone-300 text-[11px] px-2.5 py-1" title="Excused / Waived for ${currentMonthName} ${year}">Excused (₹0)${attLabel}</span>`
                  : r.status === 'Full Paid'
                  ? `<span class="badge-3d-capsule badge-3d-paid text-[11px] px-2.5 py-1 inline-flex items-center gap-1">${window.sscIcon('check', 'w-3 h-3')}<span>Full Paid</span></span>`
                  : r.status === 'Half Paid'
                  ? `<span class="badge-3d-capsule badge-3d-half text-[11px] px-2.5 py-1 inline-flex items-center gap-1">${window.sscIcon('clock', 'w-3 h-3')}<span>Half Paid</span></span>`
                  : `<span class="badge-3d-capsule badge-3d-unpaid text-[11px] px-2.5 py-1 inline-flex items-center gap-1">${window.sscIcon('hourglass', 'w-3 h-3')}<span>Pending</span></span>`;

                const reminderUrl = window.SSCStore ? window.SSCStore.getWhatsAppReminderLink(r.studentId, year, month) : '#';
                const studentObj = (window.SSCStore && typeof window.SSCStore.getStudentById === 'function')
                  ? window.SSCStore.getStudentById(r.studentId)
                  : null;
                const studentName = r.name || r.studentName || studentObj?.name || 'Student';
                const studentClass = r.class || r.studentClass || studentObj?.class || 'Tuition Batch';
                const studentDetail = studentObj?.school || studentObj?.roll_no || studentObj?.rollNo || r.school || r.rollNo || 'Regular Batch';

                // Two-Line Payment Summary (PAID / DUE)
                const paidLine = r.paidAmount > 0
                  ? `<div class="font-bold text-[13.5px] text-emerald-700 leading-tight">₹${r.paidAmount} Paid</div>`
                  : `<div class="font-medium text-[12.5px] text-stone-400 leading-tight">₹0 Paid</div>`;

                const dueLine = isDisc
                  ? `<div class="font-medium text-[11.5px] text-stone-400 mt-0.5">Due: —</div>`
                  : isNotJoined || isExcused
                  ? `<div class="font-medium text-[11.5px] text-stone-500 mt-0.5">Due: ₹0</div>`
                  : r.balance > 0
                  ? `<div class="font-bold text-[11.5px] text-red-700 mt-0.5">Due: ₹${r.balance}</div>`
                  : `<div class="font-medium text-[11.5px] text-stone-400 mt-0.5">Due: ₹0</div>`;

                // Attendance % + Fee Applicable vs Excused / Absent - No Fee control
                const attendanceRuleHtml = (isDisc || isNotJoined)
                  ? `<span class="text-stone-400 text-[12px]">—</span>`
                  : `
                    <div class="flex flex-col gap-1 min-w-[116px]">
                      <div class="flex items-center gap-1">
                        <span class="text-[10px] font-semibold text-brand-muted uppercase tracking-wide">Att:</span>
                        <input type="number"
                               min="0"
                               max="100"
                               step="1"
                               value="${hasAtt ? r.attendancePct : ''}"
                               placeholder="%"
                               title="Monthly Attendance % (0–100%, optional)"
                               onchange="handleLedgerAttendanceChange(${r.studentId}, ${year}, ${month}, this.value)"
                               class="w-12 px-1 py-0.5 text-[11px] font-mono font-bold text-brand-dark bg-[#FAF8F5] border border-[#DED4C7] rounded-md focus:bg-white focus:border-amber-500 outline-none text-center">
                        <span class="text-[10.5px] font-bold text-brand-muted">%</span>
                      </div>
                      <select onchange="handleLedgerFeeRuleChange(${r.studentId}, ${year}, ${month}, this.value)"
                              title="Set whether monthly tuition fee applies or is excused"
                              class="text-[10.5px] font-bold rounded-md px-1.5 py-0.5 border cursor-pointer outline-none ${
                                isExcused
                                  ? 'bg-stone-100 text-stone-700 border-stone-300'
                                  : 'bg-white text-brand-dark border-[#DED4C7] hover:border-stone-400'
                              }">
                        <option value="applicable" ${!isExcused ? 'selected' : ''}>Fee Applicable</option>
                        <option value="excused" ${isExcused ? 'selected' : ''}>Excused (No Fee)</option>
                      </select>
                    </div>
                  `;

                return `
                  <tr class="row-float-3d hover:bg-[#FAF7F2] transition ${isDisc || isNotJoined || isExcused ? 'opacity-75 bg-stone-50/50' : ''}">
                    <td class="py-3 px-3 font-bold text-brand-dark whitespace-nowrap">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-[13.5px] font-bold text-brand-dark">${studentName}</span>
                        ${isDisc ? `
                          <button onclick="toggleAdminStudentStatus(${r.studentId})"
                                  title="Click to mark as Continuing"
                                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 transition cursor-pointer">
                            <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span> Discontinued
                          </button>
                        ` : isNotJoined ? `
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-500 border border-stone-200" title="Student joining date is in a future month">
                            <span class="w-1.5 h-1.5 rounded-full bg-stone-400"></span> Pre-Joining
                          </span>
                        ` : `
                          <button onclick="toggleAdminStudentStatus(${r.studentId})"
                                  title="Click to mark as Discontinued"
                                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition cursor-pointer">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Continuing
                          </button>
                        `}
                      </div>
                      <span class="block text-[11px] font-normal text-brand-muted truncate max-w-[165px] mt-0.5">${studentDetail}</span>
                    </td>
                    <td class="py-3 px-2.5 whitespace-nowrap">
                      <span class="badge-3d-inset text-[11px] font-bold px-2 py-0.5 rounded text-brand-dark">${studentClass}</span>
                    </td>
                    <td class="py-3 px-2.5 font-bold text-brand-dark text-[13.5px] whitespace-nowrap">${isNotJoined ? '₹0' : isDisc ? '—' : isExcused ? `<span class="text-stone-400 line-through text-[11px] mr-1 font-normal">₹${r.regularMonthlyFee}</span><span class="text-stone-600">₹0</span>` : '₹' + r.monthlyFee}</td>
                    <td class="py-3 px-2.5 font-mono text-brand-dark text-[12.5px] whitespace-nowrap">${(isDisc || isNotJoined || isExcused) ? '—' : formatCompactLedgerDate(r.dueDate)}</td>
                    <td class="py-3 px-2.5 font-mono text-brand-muted text-[12.5px] whitespace-nowrap">${formatCompactLedgerDate(r.paidDate)}</td>
                    <td class="py-3 px-2.5 whitespace-nowrap">
                      ${paidLine}
                      ${dueLine}
                    </td>
                    <td class="py-3 px-2.5 whitespace-nowrap">${attendanceRuleHtml}</td>
                    <td id="ledger-status-cell-${r.studentId}" class="py-3 px-2.5 whitespace-nowrap">${statusBadge}</td>
                    <td class="py-3 px-3 text-right whitespace-nowrap">
                      <div class="fee-ledger-actions flex items-center justify-end gap-1.5 flex-nowrap">
                        ${isNotJoined ? `
                          <span class="text-stone-400 text-[13px] font-medium px-2">—</span>
                        ` : isDisc ? `
                          <button onclick="toggleAdminStudentStatus(${r.studentId})"
                                  class="btn-ledger-action btn-3d-tactile-sm bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold"
                                  title="Mark student as Continuing">
                            Reactivate
                          </button>
                        ` : isExcused && r.paidAmount <= 0 ? `
                          <button onclick="handleLedgerFeeRuleChange(${r.studentId}, ${year}, ${month}, 'applicable')"
                                  class="btn-ledger-action btn-3d-tactile-sm bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 font-semibold"
                                  title="Restore monthly fee obligation for this month">
                            Mark Applicable
                          </button>
                        ` : r.balance <= 0 ? `
                          <button onclick="openEditPaymentModal(${r.studentId}, ${year}, ${month})"
                                  class="btn-ledger-action btn-3d-tactile-sm bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200"
                                  title="Edit payment or reset to pending">
                            Edit
                          </button>
                          <button onclick="handleLedgerWhatsApp(${r.studentId}, ${year}, ${month})"
                                  class="btn-ledger-action btn-3d-tactile-sm bg-green-50 hover:bg-green-100 text-green-900 border border-green-200 font-semibold"
                                  title="Send WhatsApp Receipt">
                            WhatsApp
                          </button>
                          <button onclick="viewLatestReceiptForMonth(${r.studentId}, ${year}, ${month})"
                                  class="btn-ledger-action btn-3d-tactile-sm bg-stone-100 hover:bg-stone-200 text-brand-dark border border-stone-200/80 font-medium"
                                  title="View & Print Receipt">
                            Receipt
                          </button>
                        ` : `
                          <button onclick="openRecordPaymentModal(${r.studentId}, ${year}, ${month}, ${r.balance})"
                                  class="btn-ledger-action btn-3d-tactile-sm bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                                  title="Pay balance">
                            Pay Balance
                          </button>
                          <button onclick="handleLedgerWhatsApp(${r.studentId}, ${year}, ${month})"
                                  class="btn-ledger-action btn-3d-tactile-sm bg-green-50 hover:bg-green-100 text-green-900 border border-green-200 font-semibold"
                                  title="Send WhatsApp Reminder">
                            WhatsApp
                          </button>
                        `}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('');
              })()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

window.changeLedgerYear = function(newYear) {
  if (newYear === '__custom__' || newYear === 'custom') {
    promptCustomLedgerYear();
    return;
  }
  const parsed = Number(newYear);
  if (!isNaN(parsed) && parsed >= 2000 && parsed <= 2100) {
    window.currentLedgerYear = parsed;
    const container = document.getElementById('admin-tab-content-area');
    if (container) renderFeesManagementTab(container);
  }
};


window.handleAdminStudentSortChange = function(newSort) {
  adminStudentSort = newSort;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderStudentsManagementTab(container);
};

window.toggleAdminStudentClassSort = function() {
  adminStudentSort = (adminStudentSort === 'class-asc') ? 'class-desc' : 'class-asc';
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderStudentsManagementTab(container);
};

window.changeLedgerSort = function(newSort) {
  adminLedgerSort = newSort;
  window.adminLedgerSort = newSort;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderFeesManagementTab(container);
};

window.toggleLedgerClassSort = function() {
  adminLedgerSort = (adminLedgerSort === 'class-asc') ? 'class-desc' : 'class-asc';
  window.adminLedgerSort = adminLedgerSort;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderFeesManagementTab(container);
};

window.changeLedgerStatusFilter = function(newFilter) {
  adminLedgerStatusFilter = newFilter;
  window.adminLedgerStatusFilter = newFilter;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderFeesManagementTab(container);
};

window.handleLedgerAttendanceChange = function(studentId, year, month, rawValue) {
  if (!window.SSCStore || typeof window.SSCStore.setStudentMonthAttendanceAndWaiver !== 'function') return;
  const trimmed = String(rawValue === undefined || rawValue === null ? '' : rawValue).trim();
  let attendancePct = null;
  if (trimmed !== '') {
    const parsed = Number(trimmed);
    if (isNaN(parsed)) {
      showGlobalToast('Attendance % must be a number between 0 and 100.', false);
      return;
    }
    attendancePct = Math.max(0, Math.min(100, Math.round(parsed)));
  }

  try {
    const res = window.SSCStore.setStudentMonthAttendanceAndWaiver(studentId, year, month, { attendancePct, silentRender: true });
    // Update badge in place if Excused so clicking immediately into adjacent select never drops focus
    const statusCell = document.getElementById(`ledger-status-cell-${Number(studentId)}`);
    if (statusCell && res && res.monthStatus && (res.monthStatus.isWaived || res.monthStatus.status === 'Excused')) {
      const attTxt = res.monthStatus.attendancePct !== null && res.monthStatus.attendancePct !== undefined
        ? ` • ${res.monthStatus.attendancePct}%`
        : '';
      statusCell.innerHTML = `<span class="badge-3d-capsule bg-stone-100 text-stone-700 border border-stone-300 text-[11px] px-2.5 py-1">Excused (₹0)${attTxt}</span>`;
    }
    const student = window.SSCStore.getStudentById(Number(studentId));
    const name = student ? student.name : 'Student';
    showGlobalToast(
      attendancePct !== null ? `Saved ${attendancePct}% attendance for ${name}.` : `Cleared attendance % for ${name}.`,
      true
    );
    return res;
  } catch (err) {
    showGlobalToast(err.message || 'Failed to save attendance %.', false);
  }
};

window.handleLedgerFeeRuleChange = function(studentId, year, month, ruleValue) {
  if (!window.SSCStore || typeof window.SSCStore.setStudentMonthAttendanceAndWaiver !== 'function') return;
  const isWaived = ruleValue === 'excused';
  try {
    const res = window.SSCStore.setStudentMonthAttendanceAndWaiver(studentId, year, month, { isWaived });
    const student = window.SSCStore.getStudentById(Number(studentId));
    const name = student ? student.name : 'Student';
    showGlobalToast(
      isWaived
        ? `Marked ${name} as Excused (₹0) for selected month.`
        : `Restored monthly Fee Applicable for ${name}.`,
      true
    );
    return res;
  } catch (err) {
    showGlobalToast(err.message || 'Failed to update monthly fee rule.', false);
  }
};

window.toggleAdminStudentStatus = function(studentId) {
  const updated = window.SSCStore ? window.SSCStore.toggleStudentStatus(studentId) : null;
  if (updated) {
    const isDisc = updated.status === 'discontinued' || updated.status === 'inactive';
    const label = isDisc ? 'Discontinued' : 'Continuing';
    showGlobalToast(`Student "${updated.name}" is now marked as ${label}.`, true);
    const container = document.getElementById('admin-tab-content-area');
    if (container) {
      if (window.currentAdminTab === 'fees' || (window.location.hash && window.location.hash.includes('fees'))) {
        renderFeesManagementTab(container);
      } else {
        renderStudentsManagementTab(container);
      }
    }
  }
};

window.copyParentContact = function(phone, parentName, event) {
  if (event) {
    event.stopPropagation();
  }
  const cleanPhone = String(phone || '').replace(/[^\d+]/g, '');
  if (!cleanPhone || cleanPhone === '—') {
    showGlobalToast('No valid contact number available to copy.', false);
    return;
  }

  const doCopy = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(cleanPhone).catch(() => {
        fallbackCopyText(cleanPhone);
      });
    } else {
      fallbackCopyText(cleanPhone);
    }
  };

  doCopy();

  // Visual feedback on the cell and preview card
  if (event) {
    const cell = event.currentTarget || (event.target ? event.target.closest('.parent-contact-cell') : null);
    if (cell) {
      cell.classList.add('active-touch');
      const hint = cell.querySelector('.copy-hint-pill');
      if (hint) {
        const origText = hint.innerHTML;
        hint.innerHTML = `${window.sscIcon('check', 'w-3 h-3')}<span>Copied!</span>`;
        hint.classList.add('bg-emerald-100', 'text-emerald-800', 'border-emerald-300');
        setTimeout(() => {
          hint.innerHTML = origText;
          hint.classList.remove('bg-emerald-100', 'text-emerald-800', 'border-emerald-300');
          cell.classList.remove('active-touch');
        }, 1500);
      } else {
        setTimeout(() => {
          cell.classList.remove('active-touch');
        }, 1500);
      }
    }
  }

  const label = parentName ? `${cleanPhone} (${parentName})` : cleanPhone;
  showGlobalToast(`Copied ${label} to clipboard!`, true);
};

function fallbackCopyText(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  } catch (e) {
    console.warn('Fallback copy failed:', e);
  }
}
window.fallbackCopyText = fallbackCopyText;

window.changeLedgerMonth = function(newMonth) {
  window.currentLedgerMonth = Number(newMonth);
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderFeesManagementTab(container);
};

window.viewLatestReceiptForMonth = function(studentId, year, month) {
  const feeData = window.SSCStore.getStudentMonthFee(studentId, year, month);
  if (!feeData || feeData.transactions.length === 0) {
    showGlobalToast('No recorded payments found for this month.', false);
    return;
  }
  const lastTx = feeData.transactions[feeData.transactions.length - 1];
  const student = window.SSCStore.getStudentById(studentId);
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthStr = `${monthNames[month - 1]} ${year}`;
  const dueDateDisplay = feeData.dueDateDisplay || (typeof calculateStudentMonthlyDueDate === 'function' ? calculateStudentMonthlyDueDate(student, year, month) : `10th ${monthStr}`);

  printReceiptPreview(
    lastTx.receiptNo || 'REC-' + lastTx.id,
    student.name,
    student.class,
    monthStr,
    lastTx.amount,
    lastTx.date,
    lastTx.mode,
    student.phone,
    dueDateDisplay,
    student.id
  );
};

window.handleLedgerWhatsApp = function(studentId, year, month) {
  const student = window.SSCStore ? window.SSCStore.getStudentById(Number(studentId)) : null;
  if (!student) {
    showGlobalToast('Student record not found.', false);
    return;
  }

  // Extract & normalize 10-digit Indian mobile number
  let phone = (student.phone || '').replace(/\D/g, '');
  if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);

  const isValidPhone = /^[6-9]\d{9}$/.test(phone);
  if (!isValidPhone) {
    const input = prompt(
      `Enter valid 10-digit Indian mobile number for ${student.name} (starting with 6, 7, 8, or 9):`,
      phone && phone !== '0000000000' ? phone : ''
    );
    if (!input) return; // User cancelled prompt

    const cleanInput = input.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanInput)) {
      alert('Invalid mobile number. Must be a 10-digit Indian number starting with 6, 7, 8, or 9.');
      return;
    }
    phone = cleanInput;
    student.phone = phone;

    // Persist updated phone number in localStorage and Supabase
    if (typeof window.SSCStore.saveToStorage === 'function') {
      window.SSCStore.saveToStorage();
    }
    if (window.DatabaseService && typeof window.DatabaseService.syncStudentUpdate === 'function') {
      window.DatabaseService.syncStudentUpdate(student.id, { phone: phone });
    }
    showGlobalToast(`Updated contact phone for ${student.name} to ${phone}`, true);
  }

  const feeData = window.SSCStore.getStudentMonthFee(student.id, year, month);
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthStr = `${monthNames[month - 1]} ${year}`;
  const rollNo = student.rollNo || student.roll_no || `SSC-${String(student.id).padStart(3, '0')}`;

  if (feeData && (feeData.isWaived || feeData.status === 'Excused') && Number(feeData.paidAmount || 0) <= 0) {
    showGlobalToast(`${student.name}'s fee for ${monthStr} is marked Excused (₹0). No payment due.`, true);
    return;
  }

  // Check if month is Paid / Cleared
  if (feeData && feeData.balance <= 0 && feeData.paidAmount > 0) {
    const lastTx = (feeData.transactions && feeData.transactions.length > 0)
      ? feeData.transactions[feeData.transactions.length - 1]
      : ((student.feeHistory || []).find(p => p.year === year && p.month === month) || {});
    const receiptNo = lastTx.receiptNo || `REC-${year}${String(month).padStart(2, '0')}-${String(student.id).padStart(3, '0')}`;
    const rawDate = lastTx.date || new Date().toISOString().split('T')[0];
    const displayDate = typeof window.formatISODateDisplay === 'function' ? window.formatISODateDisplay(rawDate) : rawDate;
    const amountPaid = feeData.paidAmount;
    const dueDateDisplay = feeData.dueDateDisplay || (typeof calculateStudentMonthlyDueDate === 'function' ? calculateStudentMonthlyDueDate(student, year, month) : `10th ${monthStr}`);

    // Trigger high-resolution receipt PNG generation & smart WhatsApp sharing
    if (typeof window.shareReceiptImageOnWhatsApp === 'function') {
      window.shareReceiptImageOnWhatsApp({
        receiptNo,
        studentName: student.name,
        studentClass: student.class,
        month: monthStr,
        amount: amountPaid,
        date: rawDate,
        displayDate,
        mode: lastTx.mode || 'Cash',
        phone,
        dueDate: dueDateDisplay,
        studentId: student.id,
        rollNo
      });
      return;
    }
  }

  // Pending / Partial fee reminder flow (polite text reminder message)
  const balance = feeData ? feeData.balance : student.monthlyFee;
  const dueDate = feeData ? feeData.dueDateDisplay : (typeof calculateStudentMonthlyDueDate === 'function' ? calculateStudentMonthlyDueDate(student, year, month) : `10th ${monthStr}`);

  const message = `*STUDENTS STUDY CIRCLE (SSC)*\n*Tuition Fee Reminder*\n------------------------\n` +
    `Dear Parent/Student,\n` +
    `*Student:* ${student.name} (${student.class})\n` +
    `*Month:* ${monthStr}\n` +
    `*Pending Balance:* ₹${balance}\n` +
    `*Due Date:* ${dueDate}\n` +
    `------------------------\n` +
    `Please clear the pending fee at your earliest convenience. Thank you!`;

  const waUrl = `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, '_blank');
};

// ==========================================================================
// 3B. DELAYED FEE RECORDS TAB (Active Students with >= 1 Unpaid Month)
// ==========================================================================
function parseJoiningDateParts(joiningDateStr, fallbackYear = 2026) {
  let jYear = fallbackYear;
  let jMonth = 1;
  let jDay = 1;
  const raw = joiningDateStr || '2026-06-01';
  if (typeof raw === 'string' && raw.includes('-')) {
    const parts = raw.split('-').map(Number);
    jYear = parts[0] || fallbackYear;
    jMonth = parts[1] || 1;
    jDay = parts[2] || 1;
  } else {
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      jYear = d.getFullYear();
      jMonth = d.getMonth() + 1;
      jDay = d.getDate();
    }
  }
  return { jYear, jMonth, jDay };
}

function getDelayedFeeRecordsData(referenceDate = new Date()) {
  if (!window.SSCStore || typeof window.SSCStore.getStudents !== 'function') {
    return { records: [], delayedCount: 0, totalPendingMonths: 0, totalPendingAmount: 0 };
  }

  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1; // 1 to 12
  const monthNamesFull = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthNamesShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let nextMonth = currentMonth + 1;
  let nextYear = currentYear;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear++;
  }

  const students = window.SSCStore.getStudents() || [];
  const delayedRecords = [];
  let totalPendingMonthsAll = 0;
  let totalPendingAmountAll = 0;

  students.forEach(s => {
    // Only include active / continuing students
    if (!s || s.status === 'discontinued' || s.status === 'inactive') return;

    const { jYear, jMonth } = parseJoiningDateParts(s.joiningDate || s.joining_date, currentYear);

    // Skip students joining strictly after current month
    if (jYear > currentYear || (jYear === currentYear && jMonth > currentMonth)) return;

    const monthTimeline = [];
    let pendingMonthsCount = 0;
    let totalPendingFee = 0;

    let y = jYear;
    let m = jMonth;
    while (y < currentYear || (y === currentYear && m <= currentMonth)) {
      const feeData = window.SSCStore.getStudentMonthFee(s.id, y, m);
      if (feeData && !feeData.isNotJoined && !feeData.isDiscontinued) {
        const isExcused = Boolean(feeData.isWaived || feeData.status === 'Excused');
        const balance = isExcused ? 0 : Number(feeData.balance || 0);
        const paidAmount = Number(feeData.paidAmount || 0);
        const monthlyFee = isExcused ? 0 : Number(feeData.monthlyFee || s.monthlyFee || 0);

        // Exclude Excused / Waived months from unpaid count & overdue totals
        if (!isExcused && balance > 0) {
          pendingMonthsCount++;
          totalPendingFee += balance;
        }

        const isPaid = !isExcused && balance === 0 && paidAmount > 0;
        const isPartial = !isExcused && balance > 0 && paidAmount > 0;

        monthTimeline.push({
          year: y,
          month: m,
          monthFull: monthNamesFull[m - 1],
          monthShort: monthNamesShort[m - 1],
          monthLabel: `${monthNamesFull[m - 1]} ${y}`,
          lastDate: isExcused ? '—' : (feeData.dueDateDisplay || `${monthNamesShort[m - 1]} ${y}`),
          paymentDate: isExcused ? '—' : ((feeData.paidDateDisplay && feeData.paidDateDisplay !== '—') ? feeData.paidDateDisplay : '—'),
          status: isExcused ? 'Excused' : isPaid ? 'Paid' : isPartial ? 'Partial' : 'Pending',
          isWaived: isExcused,
          attendancePct: feeData.attendancePct !== undefined ? feeData.attendancePct : null,
          monthlyFee,
          paidAmount,
          balance
        });
      }

      m++;
      if (m > 12) {
        m = 1;
        y++;
      }
    }

    if (pendingMonthsCount > 0) {
      totalPendingMonthsAll += pendingMonthsCount;
      totalPendingAmountAll += totalPendingFee;

      const dueDateDisplay = typeof window.calculateStudentMonthlyDueDate === 'function'
        ? window.calculateStudentMonthlyDueDate(s, currentYear, currentMonth)
        : (monthTimeline.length > 0 ? monthTimeline[monthTimeline.length - 1].lastDate : `10 ${monthNamesShort[currentMonth - 1]} ${currentYear}`);

      const nextMonthDueDate = typeof window.calculateStudentMonthlyDueDate === 'function'
        ? window.calculateStudentMonthlyDueDate(s, nextYear, nextMonth)
        : `10 ${monthNamesShort[nextMonth - 1]} ${nextYear}`;

      delayedRecords.push({
        studentId: s.id,
        rollNo: s.rollNo || s.roll_no || `SSC-${String(s.id).padStart(3, '0')}`,
        name: s.name || 'Student',
        class: s.class || 'Class',
        parentName: s.parentName || s.fatherName || 'Parent',
        phone: s.phone || '',
        monthlyFee: Number(s.monthlyFee || 0),
        joiningDate: s.joiningDate || s.joining_date || '2026-06-01',
        pendingMonthsCount,
        totalPendingFee,
        dueDate: dueDateDisplay,
        nextMonthDueDate,
        monthTimeline,
        pendingMonthLabels: monthTimeline.filter(item => item.status !== 'Paid' && item.status !== 'Excused' && !item.isWaived).map(item => `${item.monthShort} ${item.year}`)
      });
    }
  });

  // Helper to compare class grades deterministically without extra allocations
  const getGradeOrder = (cls) => {
    const str = String(cls || '').toLowerCase();
    if (str.includes('lkg')) return -2;
    if (str.includes('ukg')) return -1;
    const match = str.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 99;
  };

  // Sort by highest pending months first, then highest total pending fee, then class ascending
  delayedRecords.sort((a, b) => {
    if (b.pendingMonthsCount !== a.pendingMonthsCount) {
      return b.pendingMonthsCount - a.pendingMonthsCount;
    }
    if (b.totalPendingFee !== a.totalPendingFee) {
      return b.totalPendingFee - a.totalPendingFee;
    }
    const gradeDiff = getGradeOrder(a.class) - getGradeOrder(b.class);
    if (gradeDiff !== 0) return gradeDiff;
    return String(a.name).localeCompare(String(b.name));
  });

  return {
    records: delayedRecords,
    delayedCount: delayedRecords.length,
    totalPendingMonths: totalPendingMonthsAll,
    totalPendingAmount: totalPendingAmountAll,
    currentYear,
    currentMonth,
    nextYear,
    nextMonth
  };
}
window.getDelayedFeeRecordsData = getDelayedFeeRecordsData;

function getDelayedTableRowsMarkup(records) {
  if (!records || records.length === 0) {
    return `
      <tr>
        <td colspan="7" class="text-center py-10 text-emerald-800 font-medium bg-emerald-50/40">
          <span class="inline-flex items-center justify-center gap-2">
            ${window.sscIcon('checkCircle', 'w-4 h-4 text-emerald-700')}
            <span>No delayed fee records match your view. All active tuition accounts are clear!</span>
          </span>
        </td>
      </tr>
    `;
  }

  return records.map(r => {
    const pendingHint = r.pendingMonthLabels.join(', ');
    return `
      <tr class="row-float-3d hover:bg-[#FAF7F2] transition">
        <td class="font-bold text-brand-dark whitespace-nowrap">
          <div class="text-[14px] font-bold text-brand-dark leading-tight">${r.name}</div>
          <div class="font-mono text-[11px] font-semibold text-brand-muted mt-0.5">${r.rollNo}</div>
        </td>
        <td class="whitespace-nowrap">
          <span class="badge-3d-inset text-[11px] font-bold px-2.5 py-0.5 rounded text-brand-dark">${r.class}</span>
        </td>
        <td class="font-semibold text-brand-dark text-[14px] whitespace-nowrap">
          ₹${r.monthlyFee.toLocaleString()}
        </td>
        <td class="whitespace-nowrap" title="Pending months: ${pendingHint}">
          <span class="inline-flex items-center justify-center min-w-[28px] h-7 px-2.5 rounded-full bg-red-100 text-red-800 border border-red-300 font-extrabold text-xs shadow-2xs">
            ${r.pendingMonthsCount}
          </span>
        </td>
        <td class="font-mono text-brand-dark text-[13px] whitespace-nowrap">
          ${r.dueDate}
        </td>
        <td class="whitespace-nowrap">
          <span class="font-extrabold text-[15px] text-red-700">₹${r.totalPendingFee.toLocaleString()}</span>
        </td>
        <td class="text-right whitespace-nowrap">
          <button onclick="openDelayedFeeNoticeModal(${r.studentId})"
                  class="btn-3d-tactile-sm px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  title="Preview & Share Official Fee Notice for ${r.name}">
            ${window.sscIcon('file', 'w-3.5 h-3.5 text-[#5C3D2E]')}
            <span>Notice</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

window.handleDelayedSearch = function(val) {
  adminDelayedSearch = (val || '').toLowerCase().trim();
  const tbody = document.getElementById('delayed-records-tbody');
  if (!tbody) return;

  const data = getDelayedFeeRecordsData();
  const filtered = adminDelayedSearch
    ? data.records.filter(r =>
        r.name.toLowerCase().includes(adminDelayedSearch) ||
        r.rollNo.toLowerCase().includes(adminDelayedSearch) ||
        r.class.toLowerCase().includes(adminDelayedSearch) ||
        (r.parentName && r.parentName.toLowerCase().includes(adminDelayedSearch))
      )
    : data.records;

  tbody.innerHTML = getDelayedTableRowsMarkup(filtered);
};

function renderDelayedFeeRecordsTab(container) {
  const { records, delayedCount, totalPendingMonths, totalPendingAmount } = getDelayedFeeRecordsData();

  const filtered = adminDelayedSearch
    ? records.filter(r =>
        r.name.toLowerCase().includes(adminDelayedSearch) ||
        r.rollNo.toLowerCase().includes(adminDelayedSearch) ||
        r.class.toLowerCase().includes(adminDelayedSearch) ||
        (r.parentName && r.parentName.toLowerCase().includes(adminDelayedSearch))
      )
    : records;

  container.innerHTML = `
    <div class="space-y-6">
      <!-- Title & Quick Search -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark">Delayed Fee Records</h3>
          <p class="text-xs text-brand-muted">Continuing students with unpaid or overdue monthly tuition fees up through the current month (sorted by highest overdue).</p>
        </div>
        <div class="flex items-center gap-3 flex-wrap">
          <div class="relative">
            <input type="text"
                   id="delayed-records-search"
                   value="${adminDelayedSearch}"
                   oninput="handleDelayedSearch(this.value)"
                   placeholder="Search student, roll no, class..."
                   class="w-64 sm:w-72 pl-9 pr-3.5 py-2 rounded-xl border border-[#DED4C7] bg-white text-xs text-brand-dark focus:ring-2 focus:ring-amber-300 outline-none">
            <span class="absolute left-3 top-2.5 text-[#705E53] pointer-events-none">${window.sscIcon('search', 'w-3.5 h-3.5')}</span>
          </div>
          <button onclick="switchAdminTab('fees')" class="px-4 py-2 rounded-xl bg-white hover:bg-[#FAF7F2] border border-[#DED4C7] text-xs font-semibold text-[#3B2314] transition cursor-pointer inline-flex items-center gap-1.5">
            ${window.sscIcon('ledger', 'w-3.5 h-3.5 text-[#5C3D2E]')}
            <span>Open Fee Ledger</span>
          </button>
        </div>
      </div>

      <!-- 3 Top Summary Cards -->
      <div class="admin-stats-grid" style="display: grid !important; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)) !important; gap: 16px !important; width: 100% !important; margin-bottom: 1.5rem !important;">
        <div class="admin-stat-card-3d"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(185,28,28,0.28) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #B91C1C !important; text-transform: uppercase !important; line-height: 1.2 !important;">Delayed Students Count</span>
            <div class="admin-stat-icon-3d bg-red-50 text-[#C85A32]" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('alert', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #B91C1C !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">${delayedCount}</div>
          <div class="admin-stat-subtitle text-red" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #DC2626 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">Continuing students with pending fee</div>
        </div>

        <div class="admin-stat-card-3d"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(180,83,9,0.28) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #B45309 !important; text-transform: uppercase !important; line-height: 1.2 !important;">Total Pending Months</span>
            <div class="admin-stat-icon-3d bg-amber-50 text-amber-800" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('hourglass', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #92400E !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">${totalPendingMonths}</div>
          <div class="admin-stat-subtitle text-amber" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #B45309 !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">Unpaid student-months to collect</div>
        </div>

        <div class="admin-stat-card-3d"
             style="padding: 22px 26px !important; box-sizing: border-box !important; min-height: 125px !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; gap: 8px !important; background: #ffffff !important; border-radius: 18px !important; border: 1.5px solid rgba(0,0,0,0.08) !important; border-bottom: 5px solid rgba(153,27,27,0.3) !important; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08) !important; overflow: visible !important;">
          <div class="admin-stat-header" style="display: flex !important; align-items: center !important; justify-content: space-between !important; width: 100% !important; margin-left: 0 !important; padding-left: 4px !important;">
            <span class="admin-stat-label" style="font-size: 0.72rem !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #991B1B !important; text-transform: uppercase !important; line-height: 1.2 !important;">Total Pending Fee (₹)</span>
            <div class="admin-stat-icon-3d bg-rose-50 text-rose-800" style="width: 34px !important; height: 34px !important; display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; box-shadow: 0 4px 8px rgba(0,0,0,0.08) !important;">${window.sscIcon('rupee', 'w-[18px] h-[18px]')}</div>
          </div>
          <div class="admin-stat-value" style="font-size: 1.85rem !important; font-weight: 800 !important; line-height: 1.1 !important; color: #991B1B !important; margin: 2px 0 !important; margin-left: 0 !important; padding-left: 4px !important; letter-spacing: -0.02em !important;">₹${totalPendingAmount.toLocaleString()}</div>
          <div class="admin-stat-subtitle text-red" style="font-size: 0.75rem !important; font-weight: 500 !important; color: #B91C1C !important; line-height: 1.35 !important; margin-left: 0 !important; padding-left: 4px !important;">Combined overdue balance due</div>
        </div>
      </div>

      <!-- Delayed Fee Records Table -->
      <div class="bg-white rounded-3xl border border-[#ECE2D2] overflow-hidden shadow-xs">
        <div class="overflow-x-auto" style="-webkit-overflow-scrolling: touch; width: 100%; display: block;">
          <table class="delayed-records-table w-full text-left">
            <thead class="bg-[#FAF6EE] text-brand-muted uppercase tracking-wider border-b border-[#ECE2D2]">
              <tr>
                <th class="whitespace-nowrap">Name</th>
                <th class="whitespace-nowrap">Class</th>
                <th class="whitespace-nowrap">Fees</th>
                <th class="whitespace-nowrap">Months</th>
                <th class="whitespace-nowrap">Due Date</th>
                <th class="whitespace-nowrap">Total Pending Fee</th>
                <th class="text-right whitespace-nowrap">Notice</th>
              </tr>
            </thead>
            <tbody id="delayed-records-tbody" class="divide-y divide-[#F4ECE1]">
              ${getDelayedTableRowsMarkup(filtered)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}
window.renderDelayedFeeRecordsTab = renderDelayedFeeRecordsTab;

// ==========================================================================
// 4. BOOKS MANAGEMENT TAB (Structured Add/Edit, Price & Stock Status)
// ==========================================================================
function renderBooksManagementTab(container) {
  const books = window.SSCStore ? window.SSCStore.getBooks() : [];

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark">Books & Study Materials Catalog</h3>
          <p class="text-xs text-brand-muted">Structured curriculum books, workbooks, practice papers, and syllabus materials.</p>
        </div>
        <button onclick="openAddBookModal()" class="px-5 py-2.5 rounded-xl bg-brand-dark hover:bg-black text-white text-xs font-bold shadow-sm transition flex items-center gap-2 self-start">
          <span>+ Add Book / Material</span>
        </button>
      </div>

      <!-- Books Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${books.map(b => `
          <div class="bg-white rounded-3xl p-5 border border-[#ECE2D2] shadow-xs flex flex-col justify-between hover:shadow-md transition">
            <div>
              <div class="flex items-center justify-between mb-3">
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${b.isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">
                  ${b.category || (b.isFree ? 'FREE MATERIAL' : 'PHYSICAL BOOK')}
                </span>
                <span class="text-xs font-semibold inline-flex items-center gap-1.5 ${b.isAvailable ? 'text-emerald-600' : 'text-red-500'}">
                  <span class="w-2 h-2 rounded-full ${b.isAvailable ? 'bg-emerald-500' : 'bg-red-500'}"></span>
                  <span>${b.isAvailable ? 'In Stock' : 'Out of Stock'}</span>
                </span>
              </div>
              <h4 class="font-serif font-bold text-lg text-brand-dark mb-1">${b.title}</h4>
              <p class="text-xs text-[#9C795C] font-semibold mb-2">${b.class} • ${b.subject || 'Comprehensive'}</p>
              <p class="text-xs text-brand-muted leading-relaxed line-clamp-2 mb-4">${b.description}</p>
              
              <div class="p-3 bg-[#FAF7F2] rounded-xl flex items-center justify-between mb-4">
                <span class="text-xs text-brand-muted font-medium">Selling Price</span>
                <span class="text-base font-bold text-brand-dark">${b.isFree ? 'Free Download' : '₹' + b.price}</span>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2 border-t border-[#F4ECE1]">
              <button onclick="openEditBookModal('${b.id}')" class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition">
                Edit Details
              </button>
              <button onclick="confirmDeleteBook('${b.id}', '${b.title}')" class="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 text-xs font-semibold transition">
                Delete
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function confirmDeleteBook(id, title) {
  if (confirm(`Move book "${title}" to Recycle Bin?\n\nYou can restore it or permanently delete it anytime from the Recycle Bin.`)) {
    window.SSCStore.deleteBook(id);
    showGlobalToast(`Book "${title}" moved to Recycle Bin.`, true);
  }
}

// ==========================================================================
// 5. CLASSES MANAGEMENT TAB (Safeguard Against Deletion with Enrolled Students)
// ==========================================================================
function renderClassesManagementTab(container) {
  const classes = window.SSCStore ? window.SSCStore.getClasses() : [];
  const classCounts = window.SSCStore ? window.SSCStore.getClassStudentCounts() : {};

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark">Tuition Programs & Batch Schedules</h3>
          <p class="text-xs text-brand-muted">Academic curriculum programs from LKG to Class 10 (5:00 PM – 7:30 PM).</p>
        </div>
        <button onclick="openAddClassModal()" class="px-5 py-2.5 rounded-xl bg-brand-dark hover:bg-black text-white text-xs font-bold shadow-sm transition flex items-center gap-2 self-start">
          <span>+ Add Class / Grade</span>
        </button>
      </div>

      <!-- Classes Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${classes.map(c => {
          const enrolledCount = classCounts[c.name] || classCounts[c.gradeCode] || 0;
          return `
            <div class="bg-white rounded-3xl p-6 border border-[#ECE2D2] shadow-xs flex flex-col justify-between hover:shadow-md transition">
              <div>
                <div class="flex items-center justify-between mb-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">${c.tag || 'Academic Program'}</span>
                  <span class="text-xs font-bold inline-flex items-center gap-1 ${c.isActive ? 'text-emerald-700' : 'text-stone-400'}">
                    ${c.isActive ? `${window.sscIcon('check', 'w-3.5 h-3.5')}<span>Active</span>` : `${window.sscIcon('x', 'w-3.5 h-3.5')}<span>Inactive</span>`}
                  </span>
                </div>
                <h4 class="font-serif font-bold text-xl text-brand-dark mb-1">${c.name}</h4>
                <p class="text-xs text-brand-muted mb-4 font-mono">${c.batchTimings || '5:00 PM – 7:30 PM'}</p>
                
                <div class="space-y-2 text-xs text-brand-muted mb-5 bg-[#FAF7F2] p-3 rounded-xl border border-[#F0EBE1]">
                  <div class="flex justify-between"><span>Monthly Fee:</span> <strong class="text-brand-dark">₹${c.monthlyFee}</strong></div>
                  <div class="flex justify-between"><span>Enrolled Students:</span> <strong class="text-brand-dark">${enrolledCount} / ${c.maxStudents}</strong></div>
                  <div class="pt-1 text-[11px] leading-snug"><strong>Subjects:</strong> ${c.subjects || 'All syllabus subjects'}</div>
                </div>
              </div>

              <div class="flex items-center justify-end gap-2 pt-2 border-t border-[#F4ECE1]">
                <button onclick="openEditClassModal('${c.id}')" class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition">
                  Edit Details
                </button>
                <button onclick="confirmDeleteClassPrompt('${c.id}', '${c.name}', ${enrolledCount})" class="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 text-xs font-semibold transition">
                  Delete
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function confirmDeleteClassPrompt(id, name, enrolledCount) {
  if (enrolledCount > 0) {
    alert(`Cannot delete "${name}"!\n\nThere are currently ${enrolledCount} student(s) actively enrolled in this class. Please reassign or remove them first.`);
    return;
  }
  if (confirm(`Move class program "${name}" to Recycle Bin?\n\nYou can restore it anytime from the Recycle Bin.`)) {
    try {
      window.SSCStore.deleteClass(id);
      showGlobalToast(`Class "${name}" moved to Recycle Bin.`, true);
    } catch (err) {
      alert(err.message);
    }
  }
}

// ==========================================================================
// 6. ENROLLMENT REQUESTS TAB (1-Click Convert to Active Student)
// ==========================================================================
function renderEnrollmentsTab(container) {
  const all = window.SSCStore ? window.SSCStore.getEnrollments() : [];
  const filtered = adminEnrollmentFilter === 'all' ? all : all.filter(e => e.status === adminEnrollmentFilter);

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark">Student Enrollment Applications</h3>
          <p class="text-xs text-brand-muted">Applications submitted via website form. Review and approve directly into student directory.</p>
        </div>
        <div class="flex items-center gap-2">
          ${['all', 'pending', 'contacted', 'approved', 'rejected'].map(st => `
            <button onclick="filterEnrollments('${st}')" class="px-3 py-1.5 rounded-xl text-xs font-bold transition capitalize ${
              adminEnrollmentFilter === st ? 'bg-brand-dark text-white' : 'bg-white border border-[#ECE2D2] text-brand-muted hover:text-brand-dark'
            }">${st}</button>
          `).join('')}
        </div>
      </div>

      <!-- Requests Table -->
      <div class="bg-white rounded-3xl border border-[#ECE2D2] overflow-hidden shadow-xs">
        <div class="overflow-x-auto" style="-webkit-overflow-scrolling: touch; width: 100%; display: block;">
          <table class="w-full text-left text-xs" style="min-width: 720px;">
            <thead class="bg-[#FAF6EE] text-brand-muted uppercase tracking-wider border-b border-[#ECE2D2]">
              <tr>
                <th class="py-3 px-4 whitespace-nowrap">Request ID</th>
                <th class="py-3 px-4 whitespace-nowrap">Student</th>
                <th class="py-3 px-4 whitespace-nowrap">Grade</th>
                <th class="py-3 px-4 whitespace-nowrap">Parent Details</th>
                <th class="py-3 px-4 whitespace-nowrap">School & Board</th>
                <th class="py-3 px-4 whitespace-nowrap">Status</th>
                <th class="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#F4ECE1]">
              ${filtered.length === 0 ? `
                <tr><td colspan="7" class="text-center py-8 text-brand-muted">No applications found in this category.</td></tr>
              ` : filtered.map(e => `
                <tr class="row-float-3d hover:bg-[#FAF7F2] transition">
                  <td class="py-3 px-4 font-mono font-bold text-[11px] text-brand-dark whitespace-nowrap">${e.requestId}</td>
                  <td class="py-3 px-4 font-bold text-brand-dark whitespace-nowrap">${e.studentName}</td>
                  <td class="py-3 px-4 whitespace-nowrap"><span class="badge-3d-inset text-[10px] font-bold px-2 py-0.5 rounded text-brand-dark">${e.requestedClass}</span></td>
                  <td class="py-3 px-4 text-brand-dark whitespace-nowrap">${e.parentName || 'Parent'}<br><span class="text-brand-muted font-mono text-[11px]">${e.phone}</span></td>
                  <td class="py-3 px-4 text-brand-muted whitespace-nowrap">${e.schoolName || '—'}<br><span class="text-[10px] font-semibold">${e.board || 'State Board'}</span></td>
                  <td class="py-3 px-4 whitespace-nowrap">
                    <span class="badge-3d-capsule text-[10px] ${
                      e.status === 'pending' ? 'badge-3d-half' :
                      e.status === 'contacted' ? 'bg-blue-100 text-blue-900 border-b-2 border-blue-300' :
                      e.status === 'approved' ? 'badge-3d-paid' : 'badge-3d-unpaid'
                    }">${e.status.toUpperCase()}</span>
                  </td>
                  <td class="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                    <button onclick="reviewEnrollmentModal('${e.requestId}')" class="btn-3d-tactile-sm px-2.5 py-1 rounded bg-brand-dark hover:bg-black text-white text-[11px] font-semibold">
                      Review / Action
                    </button>
                    <button onclick="handleDeleteEnrollmentPrompt('${e.requestId}', '${encodeURIComponent(e.studentName)}')" title="Move to Recycle Bin" class="btn-3d-tactile-sm p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 inline-flex items-center justify-center">
                      ${window.sscIcon('trash', 'w-3.5 h-3.5')}
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function filterEnrollments(status) {
  adminEnrollmentFilter = status;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderEnrollmentsTab(container);
}

function handleDeleteEnrollmentPrompt(requestId, encodedName) {
  const studentName = decodeURIComponent(encodedName);
  if (confirm(`Move enrollment application for "${studentName}" (${requestId}) to Recycle Bin?`)) {
    window.DatabaseService.deleteEnrollment(requestId);
    showGlobalToast(`Application for "${studentName}" moved to Recycle Bin.`, true);
    const container = document.getElementById('admin-tab-content-area');
    if (container) renderEnrollmentsTab(container);
    renderAdminHeader();
  }
}

// ==========================================================================
// 7. STAFF MANAGEMENT TAB (Settings Dropdown Item)
// ==========================================================================
function renderStaffManagementTab(container) {
  const staff = window.SSCStore ? window.SSCStore.getStaff() : [];

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark">Staff Directory & Permissions</h3>
          <p class="text-xs text-brand-muted">Only approved staff accounts have administrative access to student records and fee data.</p>
        </div>
        <button onclick="openRegisterStaffModal()" class="px-5 py-2.5 rounded-xl bg-brand-dark hover:bg-black text-white text-xs font-bold shadow-sm transition">
          + Add Staff Account
        </button>
      </div>

      <!-- Staff List Table -->
      <div class="bg-white rounded-3xl border border-[#ECE2D2] overflow-hidden shadow-xs">
        <div class="overflow-x-auto" style="-webkit-overflow-scrolling: touch; width: 100%; display: block;">
          <table class="w-full text-left text-xs" style="min-width: 650px;">
            <thead class="bg-[#FAF6EE] text-brand-muted uppercase tracking-wider border-b border-[#ECE2D2]">
              <tr>
                <th class="py-3 px-4 whitespace-nowrap">Staff Name</th>
                <th class="py-3 px-4 whitespace-nowrap">Email</th>
                <th class="py-3 px-4 whitespace-nowrap">Phone</th>
                <th class="py-3 px-4 whitespace-nowrap">Role</th>
                <th class="py-3 px-4 whitespace-nowrap">Status</th>
                <th class="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#F4ECE1]">
              ${staff.map(s => {
                const isPrimaryAdmin = s.email === 'admin@sscstudycircle.com' || s.id === 'stf-001';
                return `
                  <tr class="hover:bg-[#FAF7F2] transition">
                    <td class="py-3 px-4 font-bold text-brand-dark whitespace-nowrap">${s.fullName}</td>
                    <td class="py-3 px-4 text-brand-muted font-mono whitespace-nowrap">${s.email}</td>
                    <td class="py-3 px-4 text-brand-muted font-mono whitespace-nowrap">${s.phone || '—'}</td>
                    <td class="py-3 px-4 whitespace-nowrap">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${s.role === 'admin' ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-blue-100 text-blue-900'}">
                        ${s.role === 'admin' ? 'Owner / Director' : 'Staff / Faculty'}
                      </span>
                    </td>
                    <td class="py-3 px-4 whitespace-nowrap">
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                        s.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                      }">
                        ${s.status.toUpperCase()}
                      </span>
                    </td>
                    <td class="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      ${s.status === 'pending' ? `
                        <button onclick="handleApproveStaff('${s.id}')" class="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold transition inline-flex items-center gap-1">
                          ${window.sscIcon('check', 'w-3 h-3')}
                          <span>Approve</span>
                        </button>
                        <button onclick="handleRejectStaff('${s.id}')" class="px-2.5 py-1 rounded bg-red-100 hover:bg-red-200 text-red-800 text-[11px] font-semibold transition inline-flex items-center gap-1">
                          ${window.sscIcon('x', 'w-3 h-3')}
                          <span>Reject</span>
                        </button>
                      ` : !isPrimaryAdmin ? `
                        <button onclick="toggleStaffRole('${s.id}', '${s.role === 'staff' ? 'admin' : 'staff'}')" class="px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-brand-dark text-[11px] font-medium transition">
                          ${s.role === 'staff' ? 'Make Admin' : 'Demote'}
                        </button>
                        <button onclick="handleDeleteStaffPrompt('${s.id}', '${encodeURIComponent(s.fullName)}')" title="Move to Recycle Bin" class="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 inline-flex items-center justify-center transition">
                          ${window.sscIcon('trash', 'w-3.5 h-3.5')}
                        </button>
                      ` : `
                        <span class="text-brand-muted text-[11px]">Primary Director</span>
                      `}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function handleApproveStaff(id) {
  if (confirm('Approve this staff member to grant administrative access to SSC Portal?')) {
    window.DatabaseService.approveStaff(id);
    showGlobalToast('Staff account approved.', true);
  }
}

function handleRejectStaff(id) {
  if (confirm('Reject this staff registration request?')) {
    window.DatabaseService.rejectStaff(id);
    showGlobalToast('Staff account rejected.', false);
  }
}

function handleDeleteStaffPrompt(id, encodedName) {
  const fullName = decodeURIComponent(encodedName);
  if (confirm(`Move staff member "${fullName}" to Recycle Bin?`)) {
    const res = window.DatabaseService.deleteStaff(id);
    if (res.success) {
      showGlobalToast(`Staff account "${fullName}" moved to Recycle Bin.`, true);
      const container = document.getElementById('admin-tab-content-area');
      if (container) renderStaffManagementTab(container);
      renderAdminHeader();
    } else {
      showGlobalToast(res.message, false);
    }
  }
}

function toggleStaffRole(id, newRole) {
  window.DatabaseService.updateStaffRole(id, newRole);
  showGlobalToast(`Staff role updated to ${newRole}.`, true);
}

// ==========================================================================
// 8. NOTIFICATIONS TAB (Settings Dropdown Item)
// ==========================================================================
function renderNotificationsTab(container) {
  const notifs = window.DatabaseService ? window.DatabaseService.getNotifications() : [];

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark">Admin Notification Center</h3>
          <p class="text-xs text-brand-muted">Automated activity alerts, enrollments, and payment receipts.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${notifs.length > 0 ? `
            <button onclick="handleClearAllNotifications()" class="px-3.5 py-2 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-bold transition flex items-center gap-1.5 shadow-2xs">
              ${window.sscIcon('trash', 'w-3.5 h-3.5')}
              <span>Clear All</span>
            </button>
            <button onclick="handleClearReadNotifications()" class="px-3.5 py-2 rounded-xl border border-[#ECE2D2] bg-white hover:bg-stone-50 text-brand-dark text-xs font-semibold transition">
              Clear Read
            </button>
            <button onclick="markAllNotifsRead()" class="px-4 py-2 rounded-xl bg-brand-dark hover:bg-black text-white text-xs font-semibold transition">
              Mark All Read
            </button>
          ` : ''}
        </div>
      </div>

      <div class="space-y-3">
        ${notifs.length === 0 ? `
          <div class="bg-white p-12 rounded-3xl text-center text-brand-muted border border-[#ECE2D2] shadow-xs">
            <div class="w-12 h-12 rounded-2xl bg-[#FAF6EE] text-[#5C3D2E] border border-[#EAE2D7] flex items-center justify-center mx-auto mb-2">
              ${window.sscIcon('bell', 'w-6 h-6')}
            </div>
            <p class="font-bold text-brand-dark text-sm">No notifications available</p>
            <p class="text-xs text-brand-muted mt-0.5">You're all caught up! New student signups and fee payments will appear here.</p>
          </div>
        ` : notifs.map(n => `
          <div class="bg-white rounded-2xl p-4 border ${n.isRead ? 'border-[#ECE2D2] opacity-80' : 'border-amber-300 bg-amber-50/30'} flex items-start justify-between gap-4 transition shadow-xs">
            <div class="flex items-start gap-3">
              <div class="w-8 h-8 rounded-lg ${
                n.type === 'enrollment' ? 'bg-amber-100 text-[#5C3D2E]' :
                n.type === 'payment' ? 'bg-emerald-100 text-emerald-800' :
                n.type === 'staff' ? 'bg-purple-100 text-[#5C3D2E]' : 'bg-stone-100 text-[#5C3D2E]'
              } flex items-center justify-center shrink-0 mt-0.5">
                ${window.sscIcon(n.type === 'enrollment' ? 'clipboard' : n.type === 'payment' ? 'ledger' : n.type === 'staff' ? 'users' : 'bell', 'w-4 h-4')}
              </div>
              <div>
                <h5 class="text-xs font-bold text-brand-dark">${n.title}</h5>
                <p class="text-xs text-brand-muted mt-0.5 leading-relaxed">${n.message}</p>
                <span class="text-[10px] text-stone-400 font-mono mt-1 block">${new Date(n.createdAt).toLocaleString()}</span>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              ${!n.isRead ? `
                <button onclick="markNotifRead('${n.id}')" class="text-[11px] font-semibold text-brand-dark hover:underline">
                  Mark read
                </button>
              ` : ''}
              <button onclick="handleDeleteSingleNotification('${n.id}')" title="Dismiss / Clear alert" class="p-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-stone-100 transition">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function markNotifRead(id) {
  window.DatabaseService.markNotificationAsRead(id);
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderNotificationsTab(container);
  renderAdminHeader();
}

function markAllNotifsRead() {
  window.DatabaseService.markAllNotificationsAsRead();
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderNotificationsTab(container);
  renderAdminHeader();
}

function handleDeleteSingleNotification(id) {
  window.DatabaseService.deleteNotification(id);
  showGlobalToast('Notification cleared.');
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderNotificationsTab(container);
  renderAdminHeader();
}

function handleClearAllNotifications() {
  if (confirm('Clear all notifications in the notification center?')) {
    window.DatabaseService.clearAllNotifications();
    showGlobalToast('All notifications cleared.');
    const container = document.getElementById('admin-tab-content-area');
    if (container) renderNotificationsTab(container);
    renderAdminHeader();
  }
}

function handleClearReadNotifications() {
  window.DatabaseService.clearReadNotifications();
  showGlobalToast('Read notifications cleared.');
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderNotificationsTab(container);
  renderAdminHeader();
}

// ==========================================================================
// 9. RECYCLE BIN PORTAL TAB (Universal Restore & Permanent Purge)
// ==========================================================================
let adminRecycleFilter = 'all';

function renderRecycleBinTab(container) {
  const items = window.SSCStore ? window.SSCStore.getRecycleBinItems() : [];

  const counts = {
    all: items.length,
    student: items.filter(i => i.itemType === 'student').length,
    book: items.filter(i => i.itemType === 'book').length,
    class: items.filter(i => i.itemType === 'class').length,
    enrollment: items.filter(i => i.itemType === 'enrollment').length,
    staff: items.filter(i => i.itemType === 'staff').length
  };

  const filtered = adminRecycleFilter === 'all'
    ? items
    : items.filter(i => i.itemType === adminRecycleFilter);

  container.innerHTML = `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 class="font-serif text-2xl font-bold text-brand-dark flex items-center gap-2.5">
            ${window.sscIcon('trash', 'w-5 h-5 text-[#5C3D2E]')}
            <span>Recycle Bin Portal</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-stone-200 text-stone-800 font-sans">${items.length}</span>
          </h3>
          <p class="text-xs text-brand-muted mt-0.5">
            Deleted records across Students, Books, Classes, Enrollments, and Staff are preserved here. You can restore any item or permanently purge it.
          </p>
        </div>
        ${items.length > 0 ? `
          <button onclick="handleEmptyRecycleBin()" class="px-4 py-2.5 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-bold transition flex items-center gap-2 shadow-2xs self-start">
            ${window.sscIcon('alert', 'w-3.5 h-3.5')}
            <span>Empty Recycle Bin</span>
          </button>
        ` : ''}
      </div>

      <!-- Filter Pills -->
      <div class="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        ${[
          { id: 'all', label: 'All Items', icon: 'package' },
          { id: 'student', label: 'Students', icon: 'gradCap' },
          { id: 'book', label: 'Books', icon: 'book' },
          { id: 'class', label: 'Classes', icon: 'school' },
          { id: 'enrollment', label: 'Enrollments', icon: 'clipboard' },
          { id: 'staff', label: 'Staff Accounts', icon: 'users' }
        ].map(cat => {
          const isSelected = adminRecycleFilter === cat.id;
          const count = counts[cat.id] || 0;
          return `
            <button onclick="filterRecycleBin('${cat.id}')"
                    class="px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-2 border ${
                      isSelected
                        ? 'bg-[#26150A] text-white border-[#26150A] shadow-xs'
                        : 'bg-white hover:bg-[#FAF6F0] text-[#3B2314] border-[#EAE2D7]'
                    }">
              ${window.sscIcon(cat.icon, `w-3.5 h-3.5 ${isSelected ? 'text-[#FAF6F0]' : 'text-[#5C3D2E]'}`)}
              <span>${cat.label}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isSelected ? 'bg-amber-400 text-brand-dark' : 'bg-stone-100 text-stone-700'}">${count}</span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Items List -->
      <div class="bg-white rounded-3xl border border-[#ECE2D2] overflow-hidden shadow-xs">
        ${filtered.length === 0 ? `
          <div class="p-12 text-center">
            <div class="w-16 h-16 rounded-3xl bg-[#FAF6EE] text-[#5C3D2E] border border-[#EAE2D7] flex items-center justify-center mx-auto mb-3 shadow-inner">
              ${window.sscIcon('trash', 'w-7 h-7')}
            </div>
            <h4 class="font-serif font-bold text-lg text-brand-dark">Recycle Bin is Empty</h4>
            <p class="text-xs text-brand-muted mt-1 max-w-sm mx-auto">
              ${adminRecycleFilter === 'all'
                ? 'No deleted items found. When you delete any student record, book, class, enrollment, or staff member, it will safely appear here.'
                : `No deleted items in the "${adminRecycleFilter}" category.`}
            </p>
          </div>
        ` : `
          <div class="divide-y divide-[#F4ECE1]">
            ${filtered.map(item => {
              const typeBadge = {
                student: { bg: 'bg-amber-100 text-amber-900 border-amber-300', icon: 'gradCap', label: 'Student' },
                book: { bg: 'bg-blue-100 text-blue-900 border-blue-300', icon: 'book', label: 'Book' },
                class: { bg: 'bg-purple-100 text-purple-900 border-purple-300', icon: 'school', label: 'Class' },
                enrollment: { bg: 'bg-emerald-100 text-emerald-900 border-emerald-300', icon: 'clipboard', label: 'Enrollment' },
                staff: { bg: 'bg-rose-100 text-rose-900 border-rose-300', icon: 'users', label: 'Staff' }
              }[item.itemType] || { bg: 'bg-stone-100 text-stone-800 border-stone-300', icon: 'file', label: 'Item' };

              const deletedDateStr = item.deletedAt ? new Date(item.deletedAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recently';

              return `
                <div class="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-[#FAF7F2] transition">
                  <div class="flex items-start gap-3.5">
                    <div class="w-10 h-10 rounded-2xl bg-[#FAF6EE] border border-[#ECE2D2] text-[#5C3D2E] flex items-center justify-center shrink-0 mt-0.5">
                      ${window.sscIcon(typeBadge.icon, 'w-5 h-5')}
                    </div>
                    <div>
                      <div class="flex flex-wrap items-center gap-2 mb-1">
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${typeBadge.bg}">
                          ${typeBadge.label}
                        </span>
                        <h4 class="font-bold text-sm text-brand-dark">${item.title}</h4>
                      </div>
                      <p class="text-xs text-brand-muted leading-relaxed">${item.subtitle}</p>
                      <div class="flex flex-wrap items-center gap-3 text-[11px] text-stone-400 mt-1.5 font-mono">
                        <span class="inline-flex items-center gap-1">${window.sscIcon('clock', 'w-3 h-3')}<span>Deleted: ${deletedDateStr}</span></span>
                        ${item.deletedBy ? `<span class="inline-flex items-center gap-1">${window.sscIcon('user', 'w-3 h-3')}<span>By: ${item.deletedBy}</span></span>` : ''}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <button onclick="handleRestoreBinItem('${item.binId}', '${encodeURIComponent(item.title)}')"
                            class="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-xs transition flex items-center gap-1.5">
                      ${window.sscIcon('undo', 'w-3.5 h-3.5')}
                      <span>Restore</span>
                    </button>
                    <button onclick="handlePermanentDeleteBinItem('${item.binId}', '${encodeURIComponent(item.title)}')"
                            class="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-xs font-semibold transition flex items-center gap-1.5">
                      ${window.sscIcon('trash', 'w-3.5 h-3.5')}
                      <span>Delete Forever</span>
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    </div>
  `;
}

function filterRecycleBin(category) {
  adminRecycleFilter = category;
  const container = document.getElementById('admin-tab-content-area');
  if (container) renderRecycleBinTab(container);
}

function handleRestoreBinItem(binId, encodedTitle) {
  const title = decodeURIComponent(encodedTitle);
  const result = window.SSCStore ? window.SSCStore.restoreFromRecycleBin(binId) : { success: false };
  if (result.success) {
    showGlobalToast(`"${title}" restored successfully!`, true);
    const container = document.getElementById('admin-tab-content-area');
    if (container) renderRecycleBinTab(container);
    renderAdminHeader();
  } else {
    showGlobalToast(result.message || 'Failed to restore item.', false);
  }
}

function handlePermanentDeleteBinItem(binId, encodedTitle) {
  const title = decodeURIComponent(encodedTitle);
  if (confirm(`Permanently delete "${title}"?\n\nCaution: This will permanently purge this record from the database. This action CANNOT be undone.`)) {
    const result = window.SSCStore ? window.SSCStore.permanentDeleteFromRecycleBin(binId) : { success: false };
    if (result.success) {
      showGlobalToast(`"${title}" permanently deleted.`, false);
      const container = document.getElementById('admin-tab-content-area');
      if (container) renderRecycleBinTab(container);
      renderAdminHeader();
    }
  }
}

function handleEmptyRecycleBin() {
  const count = window.SSCStore ? window.SSCStore.getRecycleBinCount() : 0;
  if (count === 0) return;
  if (confirm(`Empty entire Recycle Bin?\n\nCaution: This will permanently delete ALL ${count} items in the trash across Students, Books, Classes, Enrollments, and Staff.\n\nThis CANNOT be undone. Proceed?`)) {
    window.SSCStore.emptyRecycleBin();
    showGlobalToast(`Recycle bin emptied (${count} items purged).`, false);
    const container = document.getElementById('admin-tab-content-area');
    if (container) renderRecycleBinTab(container);
    renderAdminHeader();
  }
}

// ==========================================================================
// 9. DATABASE & CLOUD SETTINGS TAB (Settings Dropdown Item)
// ==========================================================================
function renderSettingsTab(container) {
  const config = window.DatabaseService ? window.DatabaseService.getCloudConfig() : { url: '', key: '' };
  const isCloud = window.DatabaseService ? window.DatabaseService.isSupabaseConnected() : false;
  const isFestiveOn = window.DatabaseService && typeof window.DatabaseService.getFestiveModeEnabled === 'function'
    ? window.DatabaseService.getFestiveModeEnabled()
    : (localStorage.getItem('ssc_festive_enabled') !== 'false');

  container.innerHTML = `
    <div class="space-y-6">
      <div>
        <h3 class="font-serif text-2xl font-bold text-brand-dark">Database Connection & System Settings</h3>
        <p class="text-xs text-brand-muted">Configure your Supabase PostgreSQL project credentials, site ambience, and backup data.</p>
      </div>

      <!-- Festive Mode (Christmas & New Year 2027) Master Control -->
      <div class="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D7] shadow-xs">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-start sm:items-center gap-3.5">
            <div class="w-10 h-10 rounded-xl bg-[#FAF4EB] border border-[#EAE2D7] flex items-center justify-center text-[#8C6239] shrink-0">
              ${window.sscIcon('sparkles', 'w-5 h-5')}
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h4 class="font-bold text-[#26150A] text-base">Festive Mode (Christmas &amp; New Year 2027)</h4>
                <span id="admin-festive-status-pill" class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isFestiveOn ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-stone-100 text-stone-600 border border-stone-200'}">
                  ${isFestiveOn ? 'Active (ON)' : 'Disabled (OFF)'}
                </span>
              </div>
              <p class="text-xs text-[#6B5A4E] mt-0.5">
                Site-wide pine garlands, gold ribbon, Santa hat, fireworks, falling gifts, snowfall &amp; music-box melody.
              </p>
            </div>
          </div>

          <div class="inline-flex items-center p-1 rounded-xl bg-[#FAF6F0] border border-[#EAE2D7] shrink-0 self-start sm:self-center" role="group" aria-label="Festive Mode Toggle">
            <button type="button" id="btn-festive-mode-on" onclick="setAdminFestiveMode(true)"
                    class="px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${isFestiveOn ? 'bg-[#26150A] text-[#F5D28A] shadow-xs' : 'text-[#5C3D2E] hover:text-[#26150A]'}">
              ON
            </button>
            <button type="button" id="btn-festive-mode-off" onclick="setAdminFestiveMode(false)"
                    class="px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${!isFestiveOn ? 'bg-[#26150A] text-[#FAF6F0] shadow-xs' : 'text-[#5C3D2E] hover:text-[#26150A]'}">
              OFF
            </button>
          </div>
        </div>
      </div>

      <!-- Supabase Cloud Connection Box -->
      <div class="bg-white rounded-3xl p-6 sm:p-8 border border-[#ECE2D2] shadow-xs">
        <div class="flex items-center justify-between mb-4 pb-3 border-b border-[#F4ECE1]">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800 shrink-0">${window.sscIcon('zap', 'w-5 h-5')}</div>
            <div>
              <h4 class="font-bold text-brand-dark text-base">Supabase Cloud Database (PostgreSQL)</h4>
              <p class="text-xs text-brand-muted">Managed cloud backend with Row Level Security & Auth</p>
            </div>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${isCloud ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'}">
            <span class="w-2 h-2 rounded-full ${isCloud ? 'bg-emerald-500' : 'bg-stone-400'}"></span>
            <span>${isCloud ? 'Connected' : 'Offline / Local Mode'}</span>
          </span>
        </div>

        <form id="supabase-connect-form" class="space-y-4 max-w-xl">
          <div>
            <label class="block text-xs font-semibold text-brand-dark uppercase tracking-wider mb-1.5">Project URL</label>
            <input type="url" id="settings-supabase-url" value="${config.url || ''}"
                   placeholder="https://xyzcompany.supabase.co"
                   class="w-full px-4 py-3 rounded-xl border border-[#DED4C7] bg-[#FAF8F5] text-xs font-mono text-brand-dark focus:bg-white" required>
          </div>
          <div>
            <label class="block text-xs font-semibold text-brand-dark uppercase tracking-wider mb-1.5">Anon Public Key</label>
            <input type="text" id="settings-supabase-key" value="${config.key || ''}"
                   placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                   class="w-full px-4 py-3 rounded-xl border border-[#DED4C7] bg-[#FAF8F5] text-xs font-mono text-brand-dark focus:bg-white" required>
          </div>

          <div class="flex items-center gap-3 pt-2">
            <button type="submit" id="btn-save-supabase" class="px-5 py-2.5 rounded-xl bg-brand-dark hover:bg-black text-white text-xs font-bold shadow transition">
              Test & Connect Supabase
            </button>
            ${isCloud ? `
              <button type="button" onclick="triggerManualCloudSync()" class="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm">
                ${window.sscIcon('refresh', 'w-3.5 h-3.5')}
                <span>Sync Data from Cloud Now</span>
              </button>
              <button type="button" onclick="disconnectSupabaseCloud()" class="px-4 py-2.5 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold transition">
                Disconnect
              </button>
            ` : ''}
          </div>
        </form>
      </div>

      <!-- Database Backup & Export -->
      <div class="bg-white rounded-3xl p-6 sm:p-8 border border-[#ECE2D2] shadow-xs">
        <h4 class="font-bold text-brand-dark text-base mb-1">Database Backup & Portability</h4>
        <p class="text-xs text-brand-muted mb-4">Export full snapshot of students, fee records, books, classes, and applications.</p>
        <div class="flex flex-wrap items-center gap-3">
          <button onclick="downloadDatabaseBackup()" class="px-5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-brand-dark text-xs font-bold transition flex items-center gap-2">
            ${window.sscIcon('download', 'w-4 h-4 text-[#5C3D2E]')}
            <span>Download Backup (JSON)</span>
          </button>
        </div>
      </div>
    </div>
  `;

  // Bind Supabase form submit
  const form = document.getElementById('supabase-connect-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = document.getElementById('settings-supabase-url').value;
      const key = document.getElementById('settings-supabase-key').value;
      const submitBtn = document.getElementById('btn-save-supabase');
      submitBtn.disabled = true;
      submitBtn.innerText = 'Testing Connection...';

      try {
        await window.DatabaseService.testAndSaveSupabaseConfig(url, key);
        showGlobalToast('Successfully connected to Supabase!', true);
        renderSettingsTab(container);
        renderAdminHeader();
      } catch (err) {
        showGlobalToast(err.message, false);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = 'Test & Connect Supabase';
      }
    });
  }
}

async function triggerManualCloudSync() {
  if (!window.DatabaseService) return;
  showGlobalToast('Fetching latest data from Supabase Cloud tables...', true);
  const success = await window.DatabaseService.fetchInitialDataFromCloud();
  if (success) {
    showGlobalToast('Cloud synchronization complete! All tables up to date.', true);
  } else {
    showGlobalToast('Cloud fetch encountered an issue. See console for details.', false);
  }
}

function updateAdminFestiveCardUI(enabled) {
  const pill = document.getElementById('admin-festive-status-pill');
  const btnOn = document.getElementById('btn-festive-mode-on');
  const btnOff = document.getElementById('btn-festive-mode-off');
  if (pill) {
    pill.textContent = enabled ? 'Active (ON)' : 'Disabled (OFF)';
    pill.className = enabled
      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300'
      : 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600 border border-stone-200';
  }
  if (btnOn) {
    btnOn.className = enabled
      ? 'px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer bg-[#26150A] text-[#F5D28A] shadow-xs'
      : 'px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer text-[#5C3D2E] hover:text-[#26150A]';
  }
  if (btnOff) {
    btnOff.className = !enabled
      ? 'px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer bg-[#26150A] text-[#FAF6F0] shadow-xs'
      : 'px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer text-[#5C3D2E] hover:text-[#26150A]';
  }
}

window.addEventListener('sscFestiveModeChanged', (e) => {
  if (e && e.detail && typeof e.detail.enabled === 'boolean') {
    updateAdminFestiveCardUI(e.detail.enabled);
  }
});

window.setAdminFestiveMode = async function(enabled) {
  const flag = Boolean(enabled);
  if (window.DatabaseService && typeof window.DatabaseService.setFestiveModeEnabled === 'function') {
    await window.DatabaseService.setFestiveModeEnabled(flag);
  } else {
    try {
      localStorage.setItem('ssc_festive_enabled', flag ? 'true' : 'false');
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('sscFestiveModeChanged', { detail: { enabled: flag } }));
    if (window.SSCFestive && typeof window.SSCFestive.setEnabled === 'function') {
      window.SSCFestive.setEnabled(flag);
    }
  }
  updateAdminFestiveCardUI(flag);
  showGlobalToast(
    flag
      ? 'Festive Mode (Christmas & New Year 2027) turned ON.'
      : 'Festive Mode turned OFF across all screens.',
    true
  );
};

function disconnectSupabaseCloud() {
  if (confirm('Disconnect from Supabase cloud and revert to local storage?')) {
    window.DatabaseService.disconnectSupabase();
    showGlobalToast('Reverted to local database mode.');
    const container = document.getElementById('admin-tab-content-area');
    if (container) renderSettingsTab(container);
    renderAdminHeader();
  }
}

function downloadDatabaseBackup() {
  const jsonStr = window.SSCStore ? window.SSCStore.exportBackupJSON() : window.DatabaseService.exportBackupJSON();
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SSC_Study_Circle_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ==========================================================================
// REAL-TIME SYNCHRONIZATION WITH PUBLIC WEBSITE
// ==========================================================================
function syncPublicViews() {
  if (typeof updateMetricsDisplay === 'function') updateMetricsDisplay();
  if (typeof renderStudentsTable === 'function') renderStudentsTable();
  if (typeof renderBooksGrid === 'function') renderBooksGrid();
  if (typeof renderFreeMaterials === 'function') renderFreeMaterials();
}

window.openStudentFeeModal = function(id) {
  if (typeof window.openStudentModal === 'function') {
    window.openStudentModal(id);
  }
};

// Global Exports
window.AdminDashboard = {
  init: initAdminDashboard,
  switchTab: switchAdminTab,
  renderHeader: renderAdminHeader,
  renderTabContent: renderAdminTabContent
};

// ==============================================================================
// CROSS-DEVICE ENROLLMENT SYNCHRONIZATION
// ==============================================================================
async function syncEnrollmentsFromCloud() {
  if (!window.DatabaseService || typeof window.DatabaseService.fetchLatestEnrollments !== 'function') return;
  try {
    const list = await window.DatabaseService.fetchLatestEnrollments();
    if (Array.isArray(list)) {
      renderAdminHeader();
      const container = document.getElementById('admin-tab-content-area');
      if (currentAdminTab === 'enrollments' && container) {
        renderEnrollmentsTab(container);
      } else if (currentAdminTab === 'overview' && container) {
        // Update overview pending enrollments card & applications preview
        const statCards = document.querySelectorAll('.admin-stat-card-3d');
        statCards.forEach(c => {
          const lbl = c.querySelector('.admin-stat-label')?.textContent?.trim();
          const val = c.querySelector('.admin-stat-value');
          if (lbl === 'PENDING ENROLLMENTS' && val && window.SSCStore) {
            val.textContent = window.SSCStore.getPendingEnrollmentsCount();
          }
        });
      }
    }
  } catch (e) {
    console.warn('Error syncing enrollments from cloud:', e);
  }
}
window.syncEnrollmentsFromCloud = syncEnrollmentsFromCloud;

// Auto-sync when laptop window gets focus
window.addEventListener('focus', () => {
  if (window.AdminAuth && window.AdminAuth.isLoggedIn()) {
    syncEnrollmentsFromCloud();
  }
});
