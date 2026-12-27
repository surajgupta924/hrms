const Storage = (() => {
  const PREFIX = 'hrms_';
  const INIT_KEY = 'hrms_initialized_v1';

  const KEYS = {
    employees: PREFIX + 'employees',
    departments: PREFIX + 'departments',
    designations: PREFIX + 'designations',
    attendance: PREFIX + 'attendance',
    leaves: PREFIX + 'leaves',
    jobs: PREFIX + 'jobs',
    candidates: PREFIX + 'candidates',
    payroll: PREFIX + 'payroll',
    performance: PREFIX + 'performance',
    tasks: PREFIX + 'tasks',
    documents: PREFIX + 'documents',
    assets: PREFIX + 'assets',
    expenses: PREFIX + 'expenses',
    announcements: PREFIX + 'announcements',
    events: PREFIX + 'events',
    notifications: PREFIX + 'notifications',
    logs: PREFIX + 'logs',
    settings: PREFIX + 'settings'
  };

  function get(key, fallback = []) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function set(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function generateId(prefix, existingList = [], field = 'id') {
    let max = 0;
    existingList.forEach(item => {
      const val = item[field] || '';
      const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(num) && num > max) max = num;
    });
    return `${prefix}-${String(max + 1).padStart(3, '0')}`;
  }

  // Reusable CRUD helpers
  function getAll(entity) {
    return get(KEYS[entity], []);
  }

  function getById(entity, id) {
    return getAll(entity).find(item => item.id === id) || null;
  }

  function create(entity, record, idPrefix = 'REC') {
    const list = getAll(entity);
    if (!record.id) {
      record.id = generateId(idPrefix, list);
    }
    record.createdAt = record.createdAt || new Date().toISOString();
    list.unshift(record);
    set(KEYS[entity], list);
    return record;
  }

  function update(entity, id, updates) {
    const list = getAll(entity);
    const idx = list.findIndex(item => item.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
    set(KEYS[entity], list);
    return list[idx];
  }

  function remove(entity, id) {
    const list = getAll(entity);
    const filtered = list.filter(item => item.id !== id);
    set(KEYS[entity], filtered);
    return true;
  }

  // Reusable Search, Filter, Sort, Pagination
  function query(entity, { search = '', searchFields = [], filters = {}, sortBy = '', sortDir = 'asc', page = 1, pageSize = 10 } = {}) {
    let list = getAll(entity);

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(item =>
        searchFields.some(f => String(item[f] || '').toLowerCase().includes(q))
      );
    }

    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== 'All') {
        list = list.filter(item => String(item[k]) === String(v));
      }
    });

    if (sortBy) {
      list.sort((a, b) => {
        const va = a[sortBy] ?? '';
        const vb = b[sortBy] ?? '';
        if (typeof va === 'number' && typeof vb === 'number') {
          return sortDir === 'asc' ? va - vb : vb - va;
        }
        return sortDir === 'asc'
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      });
    }

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;
    const items = list.slice(start, start + pageSize);

    return { items, total, page: safePage, pageSize, totalPages };
  }

  function addLog(action, details, actor = null) {
    const user = actor || (typeof Auth !== 'undefined' ? Auth.getCurrentUser() : null);
    const logs = getAll('logs');
    logs.unshift({
      id: 'LOG-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      action,
      details,
      actor: user ? user.name : 'System',
      role: user ? user.role : 'System',
      timestamp: new Date().toISOString()
    });
    set(KEYS.logs, logs.slice(0, 100));
  }

  function addNotification(title, message, type = 'info', targetRole = 'All') {
    const notifs = getAll('notifications');
    notifs.unshift({
      id: 'NTF-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      title,
      message,
      type,
      targetRole,
      read: false,
      timestamp: new Date().toISOString()
    });
    set(KEYS.notifications, notifs.slice(0, 50));
  }

  function seedData(force = false) {
    if (!force && localStorage.getItem(INIT_KEY)) return;

    const today = new Date();
    const fmtDate = (d) => d.toISOString().split('T')[0];
    const addDays = (d, days) => {
      const n = new Date(d);
      n.setDate(n.getDate() + days);
      return n;
    };

    // 8 Departments
    const departments = [
      { id: 'DEP-001', name: 'Development', head: 'Marcus Sterling', location: 'HQ - Floor 4', budget: 1200000, description: 'Core software engineering and architecture' },
      { id: 'DEP-002', name: 'HR', head: 'Sophia Chen', location: 'HQ - Floor 2', budget: 350000, description: 'Talent acquisition, people operations & culture' },
      { id: 'DEP-003', name: 'Finance', head: 'David Kim', location: 'HQ - Floor 3', budget: 500000, description: 'Accounting, payroll, and financial planning' },
      { id: 'DEP-004', name: 'Marketing', head: 'Olivia Bennett', location: 'HQ - Floor 2', budget: 600000, description: 'Brand strategy, growth, and communications' },
      { id: 'DEP-005', name: 'Sales', head: 'Liam O\'Connor', location: 'HQ - Floor 5', budget: 800000, description: 'Enterprise sales and client partnerships' },
      { id: 'DEP-006', name: 'Operations', head: 'Noah Patel', location: 'HQ - Floor 1', budget: 450000, description: 'Business operations and facilities' },
      { id: 'DEP-007', name: 'Customer Support', head: 'Ava Martinez', location: 'Remote / Hub', budget: 300000, description: '24/7 customer success and technical support' },
      { id: 'DEP-008', name: 'Administration', head: 'Alexander Vance', location: 'HQ - Floor 6', budget: 400000, description: 'Executive leadership and governance' }
    ];

    // 10 Designations
    const designations = [
      { id: 'DES-001', title: 'Chief Executive Officer', department: 'Administration', level: 'L10', grade: 'E1', reportsTo: '-' },
      { id: 'DES-002', title: 'HR Manager', department: 'HR', level: 'L7', grade: 'M2', reportsTo: 'Chief Executive Officer' },
      { id: 'DES-003', title: 'Engineering Manager', department: 'Development', level: 'L7', grade: 'M2', reportsTo: 'Chief Executive Officer' },
      { id: 'DES-004', title: 'Senior Software Engineer', department: 'Development', level: 'L5', grade: 'IC3', reportsTo: 'Engineering Manager' },
      { id: 'DES-005', title: 'Software Engineer', department: 'Development', level: 'L4', grade: 'IC2', reportsTo: 'Engineering Manager' },
      { id: 'DES-006', title: 'Payroll Administrator', department: 'Finance', level: 'L5', grade: 'IC3', reportsTo: 'Chief Executive Officer' },
      { id: 'DES-007', title: 'Marketing Specialist', department: 'Marketing', level: 'L4', grade: 'IC2', reportsTo: 'HR Manager' },
      { id: 'DES-008', title: 'Account Executive', department: 'Sales', level: 'L5', grade: 'IC3', reportsTo: 'Chief Executive Officer' },
      { id: 'DES-009', title: 'Support Lead', department: 'Customer Support', level: 'L5', grade: 'M1', reportsTo: 'Engineering Manager' },
      { id: 'DES-010', title: 'Operations Coordinator', department: 'Operations', level: 'L3', grade: 'IC1', reportsTo: 'HR Manager' }
    ];

    // 50 Employees
    const firstNames = ['Alexander', 'Sophia', 'Marcus', 'Elena', 'David', 'Olivia', 'Liam', 'Noah', 'Ava', 'Ethan', 'Mia', 'Lucas', 'Isabella', 'Mason', 'Amelia', 'Logan', 'Harper', 'James', 'Evelyn', 'Benjamin', 'Charlotte', 'Elijah', 'Abigail', 'William', 'Emily'];
    const lastNames = ['Vance', 'Chen', 'Sterling', 'Rostova', 'Kim', 'Bennett', 'O\'Connor', 'Patel', 'Martinez', 'Wright', 'Lopez', 'Hill', 'Scott', 'Green', 'Adams', 'Baker', 'Nelson', 'Carter', 'Mitchell', 'Perez', 'Roberts', 'Turner', 'Phillips', 'Campbell', 'Parker'];
    const empTypes = ['Full Time', 'Full Time', 'Full Time', 'Part Time', 'Contract', 'Intern'];
    const statuses = ['Active', 'Active', 'Active', 'Active', 'Probation', 'On Leave'];
    const locations = ['New York HQ', 'San Francisco', 'Austin Hub', 'Remote', 'London'];

    const employees = [];
    const fixedDemoEmps = [
      { id: 'EMP-001', fullName: 'Alexander Vance', email: 'admin@hrms.com', department: 'Administration', designation: 'Chief Executive Officer', salary: 185000, status: 'Active', empType: 'Full Time', manager: '-' },
      { id: 'EMP-002', fullName: 'Sophia Chen', email: 'hr@hrms.com', department: 'HR', designation: 'HR Manager', salary: 115000, status: 'Active', empType: 'Full Time', manager: 'Alexander Vance' },
      { id: 'EMP-003', fullName: 'Marcus Sterling', email: 'manager@hrms.com', department: 'Development', designation: 'Engineering Manager', salary: 145000, status: 'Active', empType: 'Full Time', manager: 'Alexander Vance' },
      { id: 'EMP-004', fullName: 'Elena Rostova', email: 'employee@hrms.com', department: 'Development', designation: 'Software Engineer', salary: 98000, status: 'Active', empType: 'Full Time', manager: 'Marcus Sterling' },
      { id: 'EMP-005', fullName: 'David Kim', email: 'payroll@hrms.com', department: 'Finance', designation: 'Payroll Administrator', salary: 92000, status: 'Active', empType: 'Full Time', manager: 'Alexander Vance' }
    ];

    for (let i = 0; i < 50; i++) {
      const fixed = fixedDemoEmps[i];
      const fn = firstNames[i % firstNames.length];
      const ln = lastNames[(i * 3 + 2) % lastNames.length];
      const fullName = fixed ? fixed.fullName : `${fn} ${ln}`;
      const dept = fixed ? fixed.department : departments[i % departments.length].name;
      const desig = fixed ? fixed.designation : designations[i % designations.length].title;
      const joinDate = fmtDate(addDays(today, -(i * 18 + 10)));
      const dobMonth = (today.getMonth() + (i % 3)) % 12;
      const dob = fmtDate(new Date(1990 + (i % 10), dobMonth, (i % 25) + 1));

      employees.push({
        id: fixed ? fixed.id : `EMP-${String(i + 1).padStart(3, '0')}`,
        fullName,
        photo: '',
        gender: i % 2 === 0 ? 'Male' : 'Female',
        dob,
        phone: `+1 (555) ${String(200 + i).padStart(3, '0')}-${String(1000 + i * 17).slice(0, 4)}`,
        email: fixed ? fixed.email : `${fn.toLowerCase()}.${ln.toLowerCase().replace(/[^a-z]/g, '')}${i}@nexushr.com`,
        address: `${100 + i * 5} Enterprise Blvd, Suite ${10 + i}, NY`,
        department: dept,
        designation: desig,
        reportingManager: fixed ? fixed.manager : 'Marcus Sterling',
        joiningDate: joinDate,
        employmentType: fixed ? fixed.empType : empTypes[i % empTypes.length],
        salary: fixed ? fixed.salary : 55000 + (i % 10) * 8500,
        workLocation: locations[i % locations.length],
        status: fixed ? fixed.status : statuses[i % statuses.length],
        emergencyContact: `${fn} Family (+1 555-999-${String(1000 + i).slice(0, 4)})`
      });
    }

    // 15 Attendance Records
    const attStatuses = ['Present', 'Present', 'Present', 'Late', 'Half Day', 'Absent', 'On Leave'];
    const attendance = [];
    for (let i = 0; i < 15; i++) {
      const emp = employees[i % 12];
      const st = attStatuses[i % attStatuses.length];
      const isPresent = ['Present', 'Late', 'Half Day'].includes(st);
      attendance.push({
        id: `ATT-${String(i + 1).padStart(3, '0')}`,
        empId: emp.id,
        empName: emp.fullName,
        department: emp.department,
        date: fmtDate(addDays(today, -(i % 3))),
        checkIn: isPresent ? (st === 'Late' ? '09:42' : '08:55') : '-',
        checkOut: isPresent ? (st === 'Half Day' ? '13:30' : '18:05') : '-',
        workingHours: st === 'Present' ? '9.1' : st === 'Late' ? '8.4' : st === 'Half Day' ? '4.5' : '0',
        overtime: st === 'Present' && i % 4 === 0 ? '1.5' : '0',
        status: st
      });
    }

    // 10 Leave Requests
    const leaveTypes = ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Paid Leave', 'Unpaid Leave'];
    const leaveStatuses = ['Pending', 'Pending', 'Approved', 'Approved', 'Rejected'];
    const leaves = [];
    for (let i = 0; i < 10; i++) {
      const emp = employees[i + 1];
      const start = fmtDate(addDays(today, i + 2));
      const end = fmtDate(addDays(today, i + 4));
      leaves.push({
        id: `LVE-${String(i + 1).padStart(3, '0')}`,
        empId: emp.id,
        empName: emp.fullName,
        department: emp.department,
        leaveType: leaveTypes[i % leaveTypes.length],
        startDate: start,
        endDate: end,
        totalDays: 3,
        reason: 'Personal / family commitment',
        attachment: '',
        status: leaveStatuses[i % leaveStatuses.length],
        approver: 'Sophia Chen',
        remarks: i % 5 === 4 ? 'Project deadline conflict' : 'Reviewed by HR'
      });
    }

    // 10 Job Openings
    const jobs = [];
    const jobTitles = ['Senior Frontend Engineer', 'Backend Architect', 'HR Business Partner', 'Product Designer', 'DevOps Engineer', 'Data Analyst', 'Enterprise Sales Rep', 'QA Automation Lead', 'Customer Success Manager', 'Payroll Specialist'];
    for (let i = 0; i < 10; i++) {
      jobs.push({
        id: `JOB-${String(i + 1).padStart(3, '0')}`,
        title: jobTitles[i],
        department: departments[i % departments.length].name,
        hiringManager: departments[i % departments.length].head,
        jobType: i % 4 === 0 ? 'Contract' : 'Full Time',
        location: locations[i % locations.length],
        salaryRange: `$${80 + i * 5}k - $${110 + i * 5}k`,
        experience: `${2 + (i % 5)}+ years`,
        skills: 'JavaScript, Communication, Agile, Problem Solving',
        description: `We are looking for a skilled ${jobTitles[i]} to join our growing team.`,
        openingDate: fmtDate(addDays(today, -20)),
        closingDate: fmtDate(addDays(today, 25)),
        positions: (i % 3) + 1,
        status: i < 8 ? 'Open' : 'Closed'
      });
    }

    // 10 Candidates
    const stages = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer Sent', 'Hired', 'Rejected'];
    const candidates = [];
    for (let i = 0; i < 10; i++) {
      candidates.push({
        id: `CAN-${String(i + 1).padStart(3, '0')}`,
        name: `Candidate ${firstNames[(i + 5) % firstNames.length]} ${lastNames[(i + 7) % lastNames.length]}`,
        email: `candidate${i + 1}@example.com`,
        phone: `+1 555-300-${1000 + i}`,
        jobId: jobs[i % jobs.length].id,
        jobTitle: jobs[i % jobs.length].title,
        stage: stages[i % stages.length],
        experience: `${2 + (i % 6)} years`,
        interviewDate: fmtDate(addDays(today, i + 1)),
        feedback: 'Strong technical fundamentals and culture fit.',
        resumeName: `resume_${i + 1}.pdf`
      });
    }

    // 10 Payroll Records
    const payroll = [];
    for (let i = 0; i < 10; i++) {
      const emp = employees[i];
      const monthly = Math.round(emp.salary / 12);
      const basic = Math.round(monthly * 0.5);
      const hra = Math.round(monthly * 0.2);
      const conveyance = Math.round(monthly * 0.1);
      const medical = Math.round(monthly * 0.1);
      const special = Math.round(monthly * 0.1);
      const bonus = i % 3 === 0 ? 500 : 0;
      const incentives = i % 2 === 0 ? 300 : 0;
      const pf = Math.round(basic * 0.12);
      const pt = 200;
      const tds = Math.round(monthly * 0.08);
      const otherDed = 0;
      const gross = basic + hra + conveyance + medical + special + bonus + incentives;
      const deductions = pf + pt + tds + otherDed;
      const net = gross - deductions;

      payroll.push({
        id: `PAY-${String(i + 1).padStart(3, '0')}`,
        empId: emp.id,
        empName: emp.fullName,
        department: emp.department,
        month: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`,
        basic, hra, conveyance, medical, special, bonus, incentives,
        pf, pt, tds, otherDed,
        gross, deductions, net,
        status: i < 6 ? 'Paid' : 'Pending',
        paidDate: i < 6 ? fmtDate(today) : '-'
      });
    }

    // 10 Performance Reviews
    const performance = [];
    for (let i = 0; i < 10; i++) {
      const emp = employees[i + 1];
      performance.push({
        id: `PRF-${String(i + 1).padStart(3, '0')}`,
        empId: emp.id,
        empName: emp.fullName,
        department: emp.department,
        cycle: 'Q4 2026 Appraisal',
        reviewer: 'Marcus Sterling',
        productivity: 4 + (i % 2),
        communication: 4,
        teamwork: 5,
        technical: 4 + (i % 2),
        leadership: 3 + (i % 3),
        attendance: 5,
        goals: 4,
        overallScore: (4.2 + (i % 5) * 0.15).toFixed(1),
        promotionRec: i % 3 === 0 ? 'Yes' : 'No',
        feedback: 'Consistently exceeds expectations on deliverables.'
      });
    }

    // 15 Tasks
    const taskStatuses = ['To Do', 'In Progress', 'Review', 'Completed'];
    const priorities = ['Low', 'Medium', 'High', 'Urgent'];
    const tasks = [];
    for (let i = 0; i < 15; i++) {
      const emp = employees[i % 8];
      tasks.push({
        id: `TSK-${String(i + 1).padStart(3, '0')}`,
        title: `HRMS Deliverable #${i + 1}: ${['Q4 Audit', 'Onboarding Kit', 'Payroll Sync', 'Policy Update', 'Security Review'][i % 5]}`,
        description: 'Complete assigned operational milestone before the sprint deadline.',
        assigneeId: emp.id,
        assigneeName: emp.fullName,
        deadline: fmtDate(addDays(today, (i % 10) + 1)),
        priority: priorities[i % priorities.length],
        status: taskStatuses[i % taskStatuses.length]
      });
    }

    // 15 Documents
    const docCats = ['Offer Letter', 'Joining Letter', 'Employment Contract', 'Resume', 'PAN', 'Aadhaar', 'Payslip', 'Certificates'];
    const documents = [];
    for (let i = 0; i < 15; i++) {
      const emp = employees[i % 10];
      documents.push({
        id: `DOC-${String(i + 1).padStart(3, '0')}`,
        title: `${docCats[i % docCats.length]} - ${emp.fullName}`,
        category: docCats[i % docCats.length],
        empId: emp.id,
        empName: emp.fullName,
        uploadDate: fmtDate(addDays(today, -i * 3)),
        fileName: `${docCats[i % docCats.length].toLowerCase().replace(/\s+/g, '_')}_${emp.id}.pdf`,
        fileUrl: ''
      });
    }

    // 10 Assets
    const assetCats = ['Laptop', 'Monitor', 'Mobile Phone', 'ID Card', 'Desktop', 'Office Equipment'];
    const assets = [];
    for (let i = 0; i < 10; i++) {
      const emp = employees[i % 8];
      assets.push({
        id: `AST-${String(i + 1).padStart(3, '0')}`,
        name: `${assetCats[i % assetCats.length]} Pro ${2024 + (i % 3)}`,
        category: assetCats[i % assetCats.length],
        serialNumber: `SN-NX-${10000 + i * 137}`,
        purchaseDate: fmtDate(addDays(today, -120 - i * 15)),
        assignedTo: i < 8 ? emp.fullName : 'Unassigned',
        assignedEmpId: i < 8 ? emp.id : '',
        status: i < 8 ? 'Assigned' : 'Available',
        condition: i % 4 === 0 ? 'Fair' : 'Good'
      });
    }

    // 10 Expenses
    const expCats = ['Travel', 'Food', 'Accommodation', 'Internet', 'Office Supplies', 'Transport'];
    const expStatuses = ['Pending', 'Approved', 'Reimbursed', 'Rejected'];
    const expenses = [];
    for (let i = 0; i < 10; i++) {
      const emp = employees[i % 8];
      expenses.push({
        id: `EXP-${String(i + 1).padStart(3, '0')}`,
        empId: emp.id,
        empName: emp.fullName,
        category: expCats[i % expCats.length],
        amount: 45 + i * 35,
        date: fmtDate(addDays(today, -i * 2)),
        description: `Business ${expCats[i % expCats.length].toLowerCase()} expense`,
        status: expStatuses[i % expStatuses.length]
      });
    }

    // Announcements & Events
    const announcements = [
      { id: 'ANN-001', title: 'Q4 Town Hall & Annual Awards', content: 'Join us this Friday at 4:00 PM EST for our Q4 Town Hall and Employee Excellence Awards.', author: 'Sophia Chen', date: fmtDate(today), published: true },
      { id: 'ANN-002', title: 'Updated Remote Work & Leave Policy', content: 'Please review the updated 2027 hybrid work guidelines in the Documents portal.', author: 'Alexander Vance', date: fmtDate(addDays(today, -3)), published: true }
    ];

    const events = [
      { id: 'EVT-001', title: 'New Year\'s Day Holiday', date: '2027-01-01', type: 'Holiday' },
      { id: 'EVT-002', title: 'Q1 Engineering Kickoff', date: fmtDate(addDays(today, 5)), type: 'Company Event' },
      { id: 'EVT-003', title: 'Annual Benefits Enrollment', date: fmtDate(addDays(today, 12)), type: 'HR Event' }
    ];

    const settings = {
      companyName: 'NexusHR Enterprise Inc.',
      companyAddress: '100 Enterprise Blvd, New York, NY 10001',
      contactEmail: 'hr@nexushr.com',
      contactPhone: '+1 (555) 019-2834',
      workingDays: 'Mon - Fri',
      officeTimings: '09:00 AM - 06:00 PM',
      lateThreshold: '09:15 AM',
      casualLeaveQuota: 12,
      sickLeaveQuota: 10,
      earnedLeaveQuota: 15,
      theme: 'light'
    };

    set(KEYS.departments, departments);
    set(KEYS.designations, designations);
    set(KEYS.employees, employees);
    set(KEYS.attendance, attendance);
    set(KEYS.leaves, leaves);
    set(KEYS.jobs, jobs);
    set(KEYS.candidates, candidates);
    set(KEYS.payroll, payroll);
    set(KEYS.performance, performance);
    set(KEYS.tasks, tasks);
    set(KEYS.documents, documents);
    set(KEYS.assets, assets);
    set(KEYS.expenses, expenses);
    set(KEYS.announcements, announcements);
    set(KEYS.events, events);
    set(KEYS.settings, settings);
    set(KEYS.notifications, [
      { id: 'NTF-001', title: 'Welcome to NexusHR', message: 'System initialized with 50 employees and full demo data.', type: 'info', targetRole: 'All', read: false, timestamp: new Date().toISOString() }
    ]);
    set(KEYS.logs, [
      { id: 'LOG-001', action: 'System Initialized', details: 'Loaded enterprise demo dataset into LocalStorage', actor: 'System', role: 'Admin', timestamp: new Date().toISOString() }
    ]);

    localStorage.setItem(INIT_KEY, 'true');
  }

  function resetDemoData() {
    Object.values(KEYS).forEach(k => localStorage.removeItem(k));
    localStorage.removeItem(INIT_KEY);
    seedData(true);
  }

  function exportAllJSON() {
    const dump = {};
    Object.entries(KEYS).forEach(([name, k]) => {
      dump[name] = get(k);
    });
    return JSON.stringify(dump, null, 2);
  }

  function importAllJSON(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    Object.entries(KEYS).forEach(([name, k]) => {
      if (parsed[name] !== undefined) {
        set(k, parsed[name]);
      }
    });
  }

  return {
    KEYS,
    get,
    set,
    getAll,
    getById,
    create,
    update,
    remove,
    query,
    generateId,
    addLog,
    addNotification,
    seedData,
    resetDemoData,
    exportAllJSON,
    importAllJSON
  };
})();
