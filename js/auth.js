const Auth = (() => {
  const SESSION_KEY = 'hrms_current_user';
  const REMEMBER_KEY = 'hrms_remembered_email';

  const DEMO_USERS = [
    {
      id: 'USR-001',
      empId: 'EMP-001',
      name: 'Alexander Vance',
      email: 'admin@hrms.com',
      password: 'admin123',
      role: 'Admin',
      roleLabel: 'Super Admin',
      department: 'Administration',
      avatar: 'AV'
    },
    {
      id: 'USR-002',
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
      id: 'USR-003',
      empId: 'EMP-003',
      name: 'Marcus Sterling',
      email: 'manager@hrms.com',
      password: 'manager123',
      role: 'Manager',
      roleLabel: 'Engineering Manager',
      department: 'Development',
      avatar: 'MS'
    },
    {
      id: 'USR-004',
      empId: 'EMP-004',
      name: 'Elena Rostova',
      email: 'employee@hrms.com',
      password: 'employee123',
      role: 'Employee',
      roleLabel: 'Software Engineer',
      department: 'Development',
      avatar: 'ER'
    },
    {
      id: 'USR-005',
      empId: 'EMP-005',
      name: 'David Kim',
      email: 'payroll@hrms.com',
      password: 'payroll123',
      role: 'Payroll Admin',
      roleLabel: 'Payroll Administrator',
      department: 'Finance',
      avatar: 'DK'
    }
  ];

  const ROLE_PERMISSIONS = {
    'Admin': [
      'dashboard', 'employees', 'departments', 'designations', 'attendance',
      'leave', 'recruitment', 'payroll', 'performance', 'selfservice',
      'tasks', 'documents', 'assets', 'expenses', 'announcements', 'reports', 'settings'
    ],
    'HR Manager': [
      'dashboard', 'employees', 'departments', 'designations', 'attendance',
      'leave', 'recruitment', 'performance', 'selfservice', 'documents',
      'announcements', 'reports'
    ],
    'Manager': [
      'dashboard', 'employees', 'attendance', 'leave', 'performance',
      'tasks', 'selfservice', 'announcements'
    ],
    'Employee': [
      'selfservice', 'attendance', 'leave', 'tasks', 'documents', 'announcements'
    ],
    'Payroll Admin': [
      'dashboard', 'payroll', 'expenses', 'reports', 'selfservice', 'announcements'
    ]
  };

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

  function hasPermission(moduleKey) {
    const user = getCurrentUser();
    if (!user) return false;
    const perms = ROLE_PERMISSIONS[user.role] || [];
    return perms.includes(moduleKey);
  }

  function getDefaultModule() {
    const user = getCurrentUser();
    if (!user) return 'dashboard';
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
    ROLE_PERMISSIONS,
    login,
    logout,
    getCurrentUser,
    hasPermission,
    getDefaultModule,
    requireAuth
  };
})();
