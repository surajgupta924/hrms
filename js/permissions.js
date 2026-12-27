/**
 * Centralized Role-Based Access Control (RBAC) & Record-Level Scoping
 * Note: Frontend LocalStorage permission enforcement is for demo purposes only.
 * Production systems require backend authorization and database-level isolation.
 */
const Permissions = (() => {
  const ROLES = {
    SUPER_ADMIN: 'Super Admin',
    ORG_ADMIN: 'Organization Admin',
    HR_MANAGER: 'HR Manager',
    HR_EXECUTIVE: 'HR Executive',
    DEPT_MANAGER: 'Department Manager',
    TEAM_LEADER: 'Team Leader',
    PAYROLL_OFFICER: 'Accountant / Payroll Officer',
    EMPLOYEE: 'Employee'
  };

  // Action flags: view, create, edit, delete, approve, reject, export, manage
  // Scope: 'all' | 'department' | 'team' | 'own' | 'none'
  const MATRIX = {
    [ROLES.SUPER_ADMIN]: {
      dashboard:     { view: true, scope: 'all' },
      selfservice:   { view: true, edit: true, scope: 'own' },
      employees:     { view: true, create: true, edit: true, delete: true, export: true, manage: true, scope: 'all' },
      departments:   { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      designations:  { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      attendance:    { view: true, create: true, edit: true, delete: true, export: true, manage: true, scope: 'all' },
      leave:         { view: true, create: true, edit: true, delete: true, approve: true, reject: true, manage: true, scope: 'all' },
      payroll:       { view: true, create: true, edit: true, delete: true, approve: true, export: true, manage: true, scope: 'all' },
      recruitment:   { view: true, create: true, edit: true, delete: true, approve: true, manage: true, scope: 'all' },
      performance:   { view: true, create: true, edit: true, delete: true, approve: true, manage: true, scope: 'all' },
      tasks:         { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      documents:     { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      assets:        { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      expenses:      { view: true, create: true, edit: true, delete: true, approve: true, reject: true, manage: true, scope: 'all' },
      announcements: { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      reports:       { view: true, export: true, manage: true, scope: 'all' },
      settings:      { view: true, edit: true, manage: true, scope: 'all' }
    },

    [ROLES.ORG_ADMIN]: {
      dashboard:     { view: true, scope: 'all' },
      selfservice:   { view: true, edit: true, scope: 'own' },
      employees:     { view: true, create: true, edit: true, delete: true, export: true, manage: true, scope: 'all' },
      departments:   { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      designations:  { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      attendance:    { view: true, create: true, edit: true, delete: true, export: true, manage: true, scope: 'all' },
      leave:         { view: true, create: true, edit: true, delete: true, approve: true, reject: true, manage: true, scope: 'all' },
      payroll:       { view: true, create: true, edit: true, delete: true, approve: true, export: true, manage: true, scope: 'all' },
      recruitment:   { view: true, create: true, edit: true, delete: true, approve: true, manage: true, scope: 'all' },
      performance:   { view: true, create: true, edit: true, delete: true, approve: true, manage: true, scope: 'all' },
      tasks:         { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      documents:     { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      assets:        { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      expenses:      { view: true, create: true, edit: true, delete: true, approve: true, reject: true, manage: true, scope: 'all' },
      announcements: { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      reports:       { view: true, export: true, manage: true, scope: 'all' },
      settings:      { view: true, edit: true, manage: true, scope: 'all' }
    },

    [ROLES.HR_MANAGER]: {
      dashboard:     { view: true, scope: 'all' },
      selfservice:   { view: true, edit: true, scope: 'own' },
      employees:     { view: true, create: true, edit: true, delete: true, export: true, manage: true, scope: 'all' },
      departments:   { view: true, create: true, edit: true, delete: false, manage: true, scope: 'all' },
      designations:  { view: true, create: true, edit: true, delete: false, manage: true, scope: 'all' },
      attendance:    { view: true, create: true, edit: true, delete: false, export: true, manage: true, scope: 'all' },
      leave:         { view: true, create: true, edit: true, delete: false, approve: true, reject: true, manage: true, scope: 'all' },
      payroll:       { view: false, scope: 'none' },
      recruitment:   { view: true, create: true, edit: true, delete: true, approve: true, manage: true, scope: 'all' },
      performance:   { view: true, create: true, edit: true, delete: false, approve: true, manage: true, scope: 'all' },
      tasks:         { view: true, create: true, edit: true, delete: false, scope: 'all' },
      documents:     { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      assets:        { view: false, scope: 'none' },
      expenses:      { view: false, scope: 'none' },
      announcements: { view: true, create: true, edit: true, delete: true, manage: true, scope: 'all' },
      reports:       { view: true, export: true, scope: 'all' },
      settings:      { view: false, scope: 'none' }
    },

    [ROLES.HR_EXECUTIVE]: {
      dashboard:     { view: true, scope: 'all' },
      selfservice:   { view: true, edit: true, scope: 'own' },
      employees:     { view: true, create: true, edit: true, delete: false, export: false, scope: 'all' },
      departments:   { view: true, create: false, edit: false, delete: false, scope: 'all' },
      designations:  { view: true, create: false, edit: false, delete: false, scope: 'all' },
      attendance:    { view: true, create: true, edit: false, delete: false, scope: 'all' },
      leave:         { view: true, create: true, edit: false, delete: false, approve: false, reject: false, scope: 'all' },
      payroll:       { view: false, scope: 'none' },
      recruitment:   { view: true, create: true, edit: true, delete: false, approve: false, scope: 'all' },
      performance:   { view: false, scope: 'none' },
      tasks:         { view: true, create: true, edit: true, delete: false, scope: 'own' },
      documents:     { view: true, create: true, edit: false, delete: false, scope: 'all' },
      assets:        { view: false, scope: 'none' },
      expenses:      { view: false, scope: 'none' },
      announcements: { view: true, create: false, edit: false, delete: false, scope: 'all' },
      reports:       { view: false, scope: 'none' },
      settings:      { view: false, scope: 'none' }
    },

    [ROLES.DEPT_MANAGER]: {
      dashboard:     { view: true, scope: 'department' },
      selfservice:   { view: true, edit: true, scope: 'own' },
      employees:     { view: true, create: false, edit: false, delete: false, export: false, scope: 'department' },
      departments:   { view: false, scope: 'none' },
      designations:  { view: false, scope: 'none' },
      attendance:    { view: true, create: false, edit: false, delete: false, scope: 'department' },
      leave:         { view: true, create: true, edit: false, delete: false, approve: true, reject: true, scope: 'department' },
      payroll:       { view: false, scope: 'none' },
      recruitment:   { view: false, scope: 'none' },
      performance:   { view: true, create: true, edit: true, delete: false, scope: 'department' },
      tasks:         { view: true, create: true, edit: true, delete: false, scope: 'department' },
      documents:     { view: false, scope: 'none' },
      assets:        { view: false, scope: 'none' },
      expenses:      { view: false, scope: 'none' },
      announcements: { view: true, create: false, edit: false, delete: false, scope: 'all' },
      reports:       { view: true, export: true, scope: 'department' },
      settings:      { view: false, scope: 'none' }
    },

    [ROLES.TEAM_LEADER]: {
      dashboard:     { view: true, scope: 'team' },
      selfservice:   { view: true, edit: true, scope: 'own' },
      employees:     { view: true, create: false, edit: false, delete: false, scope: 'team' },
      departments:   { view: false, scope: 'none' },
      designations:  { view: false, scope: 'none' },
      attendance:    { view: true, create: false, edit: false, delete: false, scope: 'team' },
      leave:         { view: true, create: true, edit: false, delete: false, approve: false, reject: false, scope: 'team' },
      payroll:       { view: false, scope: 'none' },
      recruitment:   { view: false, scope: 'none' },
      performance:   { view: true, create: false, edit: false, delete: false, scope: 'team' },
      tasks:         { view: true, create: true, edit: true, delete: false, scope: 'team' },
      documents:     { view: false, scope: 'none' },
      assets:        { view: false, scope: 'none' },
      expenses:      { view: false, scope: 'none' },
      announcements: { view: true, create: false, edit: false, delete: false, scope: 'all' },
      reports:       { view: false, scope: 'none' },
      settings:      { view: false, scope: 'none' }
    },

    [ROLES.PAYROLL_OFFICER]: {
      dashboard:     { view: true, scope: 'all' },
      selfservice:   { view: true, edit: true, scope: 'own' },
      employees:     { view: false, scope: 'none' },
      departments:   { view: false, scope: 'none' },
      designations:  { view: false, scope: 'none' },
      attendance:    { view: false, scope: 'none' },
      leave:         { view: false, scope: 'none' },
      payroll:       { view: true, create: true, edit: true, delete: false, approve: true, export: true, manage: true, scope: 'all' },
      recruitment:   { view: false, scope: 'none' },
      performance:   { view: false, scope: 'none' },
      tasks:         { view: false, scope: 'none' },
      documents:     { view: false, scope: 'none' },
      assets:        { view: false, scope: 'none' },
      expenses:      { view: true, create: false, edit: true, delete: false, approve: true, reject: true, manage: true, scope: 'all' },
      announcements: { view: true, create: false, edit: false, delete: false, scope: 'all' },
      reports:       { view: true, export: true, scope: 'payroll' },
      settings:      { view: false, scope: 'none' }
    },

    [ROLES.EMPLOYEE]: {
      dashboard:     { view: false, scope: 'none' },
      selfservice:   { view: true, edit: true, scope: 'own' },
      employees:     { view: false, scope: 'none' },
      departments:   { view: false, scope: 'none' },
      designations:  { view: false, scope: 'none' },
      attendance:    { view: true, create: true, edit: false, delete: false, scope: 'own' },
      leave:         { view: true, create: true, edit: false, delete: false, approve: false, reject: false, scope: 'own' },
      payroll:       { view: false, scope: 'none' },
      recruitment:   { view: false, scope: 'none' },
      performance:   { view: false, scope: 'none' },
      tasks:         { view: true, create: false, edit: true, delete: false, scope: 'own' },
      documents:     { view: true, create: true, edit: false, delete: false, scope: 'own' },
      assets:        { view: false, scope: 'none' },
      expenses:      { view: true, create: true, edit: false, delete: false, scope: 'own' },
      announcements: { view: true, create: false, edit: false, delete: false, scope: 'all' },
      reports:       { view: false, scope: 'none' },
      settings:      { view: false, scope: 'none' }
    }
  };

  function getUser() {
    return typeof Auth !== 'undefined' ? Auth.getCurrentUser() : null;
  }

  function can(moduleKey, action = 'view') {
    const user = getUser();
    if (!user) return false;
    const roleMap = MATRIX[user.role];
    if (!roleMap) return false;
    const modPerms = roleMap[moduleKey];
    if (!modPerms) return false;
    return Boolean(modPerms[action]);
  }

  function getScope(moduleKey) {
    const user = getUser();
    if (!user) return 'none';
    return MATRIX[user.role]?.[moduleKey]?.scope || 'none';
  }

  function filterRecords(moduleKey, records = [], { empIdField = 'empId', deptField = 'department' } = {}) {
    const user = getUser();
    if (!user) return [];
    const scope = getScope(moduleKey);
    if (scope === 'all') return records;
    if (scope === 'none') return [];
    if (scope === 'own') {
      return records.filter(r => r[empIdField] === user.empId || r.id === user.empId || r.assigneeId === user.empId);
    }
    if (scope === 'department' || scope === 'team') {
      return records.filter(r => r[deptField] === user.department || r[empIdField] === user.empId || r.id === user.empId);
    }
    return [];
  }

  function guard(moduleKey, action = 'view') {
    if (!can(moduleKey, action)) {
      if (typeof App !== 'undefined') {
        App.toast(`Access Denied: You do not have permission to ${action} ${moduleKey}.`, 'error');
      }
      return false;
    }
    return true;
  }

  return {
    ROLES,
    MATRIX,
    can,
    getScope,
    filterRecords,
    guard
  };
})();
