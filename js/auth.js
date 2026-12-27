const Auth = (() => {
  const SESSION_KEY = 'hrms_current_user';
  const REMEMBER_KEY = 'hrms_remembered_email';

  const DEMO_USERS = [
    {
      id: 'USR-001',
      empId: 'EMP-001',
      name: 'Alexander Vance',
      email: 'superadmin@hrms.com',
      password: 'admin123',
      role: 'Super Admin',
      roleLabel: 'Super Admin',
      department: 'Administration',
      avatar: 'AV'
    },
    {
      id: 'USR-002',
      empId: 'EMP-001',
      name: 'Victoria Sterling',
      email: 'admin@hrms.com',
      password: 'admin123',
      role: 'Organization Admin',
      roleLabel: 'Organization Admin',
      department: 'Administration',
      avatar: 'VS'
    },
    {
      id: 'USR-003',
      empId: 'EMP-002',
      name: 'Sophia Chen',
      email: 'hr@hrms.com',
      password: 'hr123',
      role: 'HR Manager',
      roleLabel: 'HR Manager',
      department: 'HR',
      avatar: 'SC'
    },
    {
      id: 'USR-004',
      empId: 'EMP-006',
      name: 'Liam Carter',
      email: 'hrexec@hrms.com',
      password: 'hrexec123',
      role: 'HR Executive',
      roleLabel: 'HR Executive',
      department: 'HR',
      avatar: 'LC'
    },
    {
      id: 'USR-005',
      empId: 'EMP-003',
      name: 'Marcus Sterling',
      email: 'manager@hrms.com',
      password: 'manager123',
      role: 'Department Manager',
      roleLabel: 'Department Manager',
      department: 'Development',
      avatar: 'MS'
    },
    {
      id: 'USR-006',
      empId: 'EMP-007',
      name: 'Noah Patel',
      email: 'teamlead@hrms.com',
      password: 'lead123',
      role: 'Team Leader',
      roleLabel: 'Team Leader',
      department: 'Development',
      avatar: 'NP'
    },
    {
      id: 'USR-007',
      empId: 'EMP-005',
      name: 'David Kim',
      email: 'payroll@hrms.com',
      password: 'payroll123',
      role: 'Accountant / Payroll Officer',
      roleLabel: 'Payroll Officer',
      department: 'Finance',
      avatar: 'DK'
    },
    {
      id: 'USR-008',
      empId: 'EMP-004',
      name: 'Elena Rostova',
      email: 'employee@hrms.com',
      password: 'employee123',
      role: 'Employee',
      roleLabel: 'Software Engineer',
      department: 'Development',
      avatar: 'ER'
    }
  ];

  function login(email, password, remember = false) {
    const user = DEMO_USERS.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!user) {
      return { success: false, message: 'Invalid email or password. Try one of the demo accounts below.' };
    }
    const sessionUser = { ...user };
    delete sessionUser.password;
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    if (remember) {
      localStorage.setItem(REMEMBER_KEY, email);
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
    return { success: true, user: sessionUser };
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = 'login.html';
  }

  function getCurrentUser() {
    try {
      const data = localStorage.getItem(SESSION_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  function hasPermission(moduleKey, action = 'view') {
    if (typeof Permissions !== 'undefined') {
      return Permissions.can(moduleKey, action);
    }
    return false;
  }

  function getDefaultModule() {
    const user = getCurrentUser();
    if (!user) return 'selfservice';
    if (user.role === 'Employee') return 'selfservice';
    return 'dashboard';
  }

  function requireAuth() {
    const user = getCurrentUser();
    if (!user) {
      window.location.href = 'login.html';
      return null;
    }
    return user;
  }

  return {
    DEMO_USERS,
    login,
    logout,
    getCurrentUser,
    hasPermission,
    getDefaultModule,
    requireAuth
  };
})();
