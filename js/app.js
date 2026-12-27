const App = (() => {
  let currentModule = 'dashboard';
  let activeCharts = [];

  const NAV_ITEMS = [
    { section: 'Overview' },
    { key: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-chart-pie', subtitle: 'Enterprise HR Analytics & Overview' },
    { key: 'selfservice', label: 'Self-Service Portal', icon: 'fa-solid fa-user-check', subtitle: 'Personal Profile, Attendance & Payslips' },

    { section: 'Workforce' },
    { key: 'employees', label: 'Employees', icon: 'fa-solid fa-users', subtitle: 'Employee Directory & Lifecycle' },
    { key: 'departments', label: 'Departments', icon: 'fa-solid fa-building', subtitle: 'Department Structure & Budgets' },
    { key: 'designations', label: 'Designations & Org', icon: 'fa-solid fa-sitemap', subtitle: 'Job Grades & Organizational Chart' },

    { section: 'Time & Pay' },
    { key: 'attendance', label: 'Attendance', icon: 'fa-solid fa-clock', subtitle: 'Daily Check-in, Shifts & Overtime' },
    { key: 'leave', label: 'Leave Management', icon: 'fa-solid fa-calendar-minus', subtitle: 'Leave Requests, Approvals & Balances' },
    { key: 'payroll', label: 'Payroll', icon: 'fa-solid fa-money-check-dollar', subtitle: 'Salary Structures & Payslips' },

    { section: 'Talent & Growth' },
    { key: 'recruitment', label: 'Recruitment (ATS)', icon: 'fa-solid fa-briefcase', subtitle: 'Job Openings & Candidate Pipeline' },
    { key: 'performance', label: 'Performance', icon: 'fa-solid fa-chart-line', subtitle: 'Appraisals, KPIs & Scorecards' },
    { key: 'tasks', label: 'Tasks & Projects', icon: 'fa-solid fa-list-check', subtitle: 'Kanban Task Board & Assignments' },

    { section: 'Operations' },
    { key: 'documents', label: 'Documents', icon: 'fa-solid fa-folder-open', subtitle: 'Employee & Company Documents' },
    { key: 'assets', label: 'Company Assets', icon: 'fa-solid fa-laptop', subtitle: 'IT Hardware & Asset Tracking' },
    { key: 'expenses', label: 'Expenses', icon: 'fa-solid fa-receipt', subtitle: 'Expense Claims & Reimbursements' },
    { key: 'announcements', label: 'Announcements & Events', icon: 'fa-solid fa-bullhorn', subtitle: 'Company News, Holidays & Birthdays' },

    { section: 'System' },
    { key: 'reports', label: 'Reports & Analytics', icon: 'fa-solid fa-file-export', subtitle: 'Exportable & Printable HR Reports' },
    { key: 'settings', label: 'Settings', icon: 'fa-solid fa-gear', subtitle: 'Company Profile, Policies & Backup' }
  ];

  const MODULE_HANDLERS = {
    dashboard: () => DashboardModule.render(),
    selfservice: () => SelfServiceModule.render(),
    employees: () => EmployeesModule.render(),
    departments: () => DepartmentsModule.render(),
    designations: () => DesignationsModule.render(),
    attendance: () => AttendanceModule.render(),
    leave: () => LeaveModule.render(),
    payroll: () => PayrollModule.render(),
    recruitment: () => RecruitmentModule.render(),
    performance: () => PerformanceModule.render(),
    tasks: () => TasksModule.render(),
    documents: () => DocumentsModule.render(),
    assets: () => AssetsModule.render(),
    expenses: () => ExpensesModule.render(),
    announcements: () => AnnouncementsModule.render(),
    reports: () => ReportsModule.render(),
    settings: () => SettingsModule.render()
  };

  function init() {
    const user = Auth.requireAuth();
    if (!user) return;

    Storage.seedData(false);

    // Populate topbar user info
    document.getElementById('topbarAvatar').textContent = user.avatar || user.name.slice(0, 2).toUpperCase();
    document.getElementById('topbarUserName').textContent = user.name;
    document.getElementById('topbarUserRole').textContent = user.roleLabel || user.role;

    renderSidebar();
    setupEventListeners();
    NotificationsModule.refreshBadge();

    // Hide settings in user dropdown if unauthorized
    const settingsMenuItem = document.querySelector('#userDropdown .dropdown-item[onclick*="settings"]');
    if (settingsMenuItem && !Permissions.can('settings', 'view')) {
      settingsMenuItem.style.display = 'none';
    }

    const hashMod = window.location.hash.replace('#', '');
    const defaultMod = hashMod && MODULE_HANDLERS[hashMod] ? hashMod : Auth.getDefaultModule();
    navigate(defaultMod);
  }

  function renderSidebar(filterText = '') {
    const nav = document.getElementById('sidebarNav');
    const q = filterText.toLowerCase();
    let html = '';

    NAV_ITEMS.forEach(item => {
      if (item.section) {
        if (!q) html += `<div class="nav-section-title">${item.section}</div>`;
        return;
      }
      if (!Auth.hasPermission(item.key)) return;
      if (q && !item.label.toLowerCase().includes(q)) return;

      const activeClass = currentModule === item.key ? 'active' : '';
      html += `
        <div class="nav-item ${activeClass}" data-module="${item.key}" onclick="App.navigate('${item.key}')">
          <i class="${item.icon}"></i>
          <span>${item.label}</span>
        </div>
      `;
    });

    nav.innerHTML = html;
  }

  function navigate(moduleKey) {
    currentModule = moduleKey;
    destroyCharts();

    if (!Permissions.can(moduleKey, 'view')) {
      document.getElementById('topbarTitle').textContent = 'Access Denied';
      document.getElementById('topbarSubtitle').textContent = 'Unauthorized Module Access';
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      document.getElementById('mainContent').innerHTML = `
        <div class="card" style="max-width: 560px; margin: 48px auto; text-align: center; padding: 40px 28px;">
          <div style="width:64px; height:64px; border-radius:50%; background:var(--danger-bg); color:var(--danger); display:flex; align-items:center; justify-content:center; font-size:28px; margin:0 auto 16px;">
            <i class="fa-solid fa-shield-halved"></i>
          </div>
          <h2 style="margin-bottom:8px;">Access Denied</h2>
          <p class="text-muted mb-4">Your current role (<strong>${Auth.getCurrentUser()?.role}</strong>) does not have permission to access the <strong>${moduleKey}</strong> module.</p>
          <button class="btn btn-primary" onclick="App.navigate('${Auth.getDefaultModule()}')">
            <i class="fa-solid fa-arrow-left"></i> Return to Authorized Workspace
          </button>
        </div>
      `;
      return;
    }

    if (window.location.hash !== '#' + moduleKey) {
      history.replaceState(null, '', '#' + moduleKey);
    }

    const meta = NAV_ITEMS.find(i => i.key === moduleKey);
    if (meta) {
      document.getElementById('topbarTitle').textContent = meta.label;
      document.getElementById('topbarSubtitle').textContent = meta.subtitle;
    }

    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.module === moduleKey);
    });

    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');

    const handler = MODULE_HANDLERS[moduleKey];
    if (handler) {
      handler();
    }
  }

  function setupEventListeners() {
    document.getElementById('navSearchInput').addEventListener('input', (e) => {
      renderSidebar(e.target.value);
    });

    document.getElementById('openSidebarBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('open');
    });

    document.getElementById('closeSidebarBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
    });

    // Dropdowns
    const userBtn = document.getElementById('userMenuBtn');
    const userDrop = document.getElementById('userDropdown');
    const notifBtn = document.getElementById('notifBellBtn');
    const notifDrop = document.getElementById('notifDropdown');

    userBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDrop.classList.remove('show');
      userDrop.classList.toggle('show');
    });

    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      userDrop.classList.remove('show');
      NotificationsModule.renderDropdown();
      notifDrop.classList.toggle('show');
    });

    document.addEventListener('click', () => {
      userDrop.classList.remove('show');
      notifDrop.classList.remove('show');
    });

    window.addEventListener('hashchange', () => {
      const mod = window.location.hash.replace('#', '');
      if (mod && MODULE_HANDLERS[mod]) {
        navigate(mod);
      }
    });
  }

  function openModal({ title, bodyHtml, footerHtml = '', size = '' }) {
    const dialog = document.getElementById('globalModalDialog');
    dialog.className = 'modal-dialog' + (size ? ` ${size}` : '');
    document.getElementById('globalModalTitle').textContent = title;
    document.getElementById('globalModalBody').innerHTML = bodyHtml;
    document.getElementById('globalModalFooter').innerHTML = footerHtml;
    document.getElementById('globalModal').classList.add('show');
  }

  function closeModal() {
    document.getElementById('globalModal').classList.remove('show');
  }

  function confirmDialog(title, message, onConfirm) {
    openModal({
      title,
      size: 'modal-sm',
      bodyHtml: `<p style="color: var(--text-muted);">${message}</p>`,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-danger" id="confirmActionBtn">Confirm</button>
      `
    });
    document.getElementById('confirmActionBtn').onclick = () => {
      closeModal();
      onConfirm();
    };
  }

  function toast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon = type === 'success' ? 'fa-circle-check' : type === 'error' ? 'fa-circle-xmark' : type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info';
    el.innerHTML = `<i class="fa-solid ${icon}"></i><span>${message}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  function registerChart(chartInstance) {
    activeCharts.push(chartInstance);
  }

  function destroyCharts() {
    activeCharts.forEach(c => {
      try { c.destroy(); } catch {}
    });
    activeCharts = [];
  }

  function renderPagination(total, page, pageSize, onPageChangeFnName) {
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const end = Math.min(page * pageSize, total);

    let buttons = `<button class="page-btn" ${page <= 1 ? 'disabled' : ''} onclick="${onPageChangeFnName}(${page - 1})">Prev</button>`;
    for (let i = 1; i <= totalPages; i++) {
      if (totalPages > 7 && Math.abs(i - page) > 2 && i !== 1 && i !== totalPages) continue;
      buttons += `<button class="page-btn ${i === page ? 'active' : ''}" onclick="${onPageChangeFnName}(${i})">${i}</button>`;
    }
    buttons += `<button class="page-btn" ${page >= totalPages ? 'disabled' : ''} onclick="${onPageChangeFnName}(${page + 1})">Next</button>`;

    return `
      <div class="pagination-bar">
        <div class="pagination-info">Showing ${start} to ${end} of ${total} entries</div>
        <div class="pagination-controls">${buttons}</div>
      </div>
    `;
  }

  function formatCurrency(val) {
    return '$' + Number(val || 0).toLocaleString();
  }

  return {
    init,
    navigate,
    openModal,
    closeModal,
    confirmDialog,
    toast,
    registerChart,
    renderPagination,
    formatCurrency
  };
})();

document.addEventListener('DOMContentLoaded', App.init);
