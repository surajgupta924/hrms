const EmployeesModule = (() => {
  let state = { search: '', department: 'All', designation: 'All', status: 'All', sortBy: 'id', sortDir: 'asc', page: 1, pageSize: 10 };

  function render() {
    if (!Permissions.guard('employees', 'view')) return;
    const depts = Storage.getAll('departments');
    const desigs = Storage.getAll('designations');
    const canCreate = Permissions.can('employees', 'create');
    const canEdit = Permissions.can('employees', 'edit');
    const canDelete = Permissions.can('employees', 'delete');

    // Apply record-level scoping before pagination
    let scoped = Permissions.filterRecords('employees', Storage.getAll('employees'));
    if (state.search) {
      const q = state.search.toLowerCase();
      scoped = scoped.filter(e => ['id', 'fullName', 'email', 'department', 'designation'].some(f => String(e[f] || '').toLowerCase().includes(q)));
    }
    if (state.department !== 'All') scoped = scoped.filter(e => e.department === state.department);
    if (state.designation !== 'All') scoped = scoped.filter(e => e.designation === state.designation);
    if (state.status !== 'All') scoped = scoped.filter(e => e.status === state.status);

    const total = scoped.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    const safePage = Math.min(Math.max(1, state.page), totalPages);
    const start = (safePage - 1) * state.pageSize;
    const res = { items: scoped.slice(start, start + state.pageSize), total, page: safePage, pageSize: state.pageSize };

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Employee Directory</h2>
          <p>Manage ${res.total} employees across ${depts.length} departments</p>
        </div>
        <div class="module-header-actions">
          ${canCreate ? `<button class="btn btn-primary" onclick="EmployeesModule.openForm()">
            <i class="fa-solid fa-user-plus"></i> Add Employee
          </button>` : ''}
        </div>
      </div>

      <div class="card">
        <div class="filters-bar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" placeholder="Search by ID, name, email..." value="${state.search}" oninput="EmployeesModule.onSearch(this.value)">
          </div>
          <select class="filter-select" onchange="EmployeesModule.onFilter('department', this.value)">
            <option value="All">All Departments</option>
            ${depts.map(d => `<option value="${d.name}" ${state.department === d.name ? 'selected' : ''}>${d.name}</option>`).join('')}
          </select>
          <select class="filter-select" onchange="EmployeesModule.onFilter('designation', this.value)">
            <option value="All">All Designations</option>
            ${desigs.map(d => `<option value="${d.title}" ${state.designation === d.title ? 'selected' : ''}>${d.title}</option>`).join('')}
          </select>
          <select class="filter-select" onchange="EmployeesModule.onFilter('status', this.value)">
            <option value="All">All Statuses</option>
            ${['Active', 'Probation', 'On Leave', 'Resigned', 'Terminated'].map(s => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th onclick="EmployeesModule.onSort('id')">ID</th>
                <th onclick="EmployeesModule.onSort('fullName')">Employee</th>
                <th onclick="EmployeesModule.onSort('department')">Department</th>
                <th onclick="EmployeesModule.onSort('designation')">Designation</th>
                <th onclick="EmployeesModule.onSort('employmentType')">Type</th>
                <th onclick="EmployeesModule.onSort('salary')">Salary</th>
                <th onclick="EmployeesModule.onSort('status')">Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${res.items.length === 0 ? `<tr><td colspan="8"><div class="empty-state"><i class="fa-solid fa-users-slash"></i><p>No employees found</p></div></td></tr>` : res.items.map(e => `
                <tr>
                  <td class="font-semibold">${e.id}</td>
                  <td>
                    <div class="table-user-cell">
                      <div class="table-avatar">${e.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
                      <div>
                        <div class="font-semibold" style="cursor:pointer; color:var(--primary);" onclick="EmployeesModule.viewProfile('${e.id}')">${e.fullName}</div>
                        <div class="text-sm text-muted">${e.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>${e.department}</td>
                  <td>${e.designation}</td>
                  <td>${e.employmentType}</td>
                  <td>${App.formatCurrency(e.salary)}</td>
                  <td>${statusBadge(e.status)}</td>
                  <td>
                    <div class="flex gap-2">
                      <button class="btn-icon" title="View Profile" onclick="EmployeesModule.viewProfile('${e.id}')"><i class="fa-regular fa-eye"></i></button>
                      ${canEdit ? `<button class="btn-icon" title="Edit" onclick="EmployeesModule.openForm('${e.id}')"><i class="fa-regular fa-pen-to-square"></i></button>` : ''}
                      ${canDelete ? `<button class="btn-icon delete" title="Delete" onclick="EmployeesModule.remove('${e.id}')"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${App.renderPagination(res.total, res.page, res.pageSize, 'EmployeesModule.onPage')}
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function statusBadge(s) {
    const map = { Active: 'badge-success', Probation: 'badge-warning', 'On Leave': 'badge-info', Resigned: 'badge-gray', Terminated: 'badge-danger' };
    return `<span class="badge ${map[s] || 'badge-gray'}">${s}</span>`;
  }

  function onSearch(v) { state.search = v; state.page = 1; render(); }
  function onFilter(k, v) { state[k] = v; state.page = 1; render(); }
  function onSort(col) {
    state.sortDir = state.sortBy === col && state.sortDir === 'asc' ? 'desc' : 'asc';
    state.sortBy = col;
    render();
  }
  function onPage(p) { state.page = p; render(); }

  function openForm(id = null) {
    if (!Permissions.guard('employees', id ? 'edit' : 'create')) return;
    const emp = id ? Storage.getById('employees', id) : null;
    const depts = Storage.getAll('departments');
    const desigs = Storage.getAll('designations');

    App.openModal({
      title: emp ? `Edit Employee (${emp.id})` : 'Add New Employee',
      size: 'modal-lg',
      bodyHtml: `
        <form id="empForm" class="form-grid">
          <div class="form-group">
            <label class="form-label">Full Name <span class="required">*</span></label>
            <input type="text" id="efName" class="form-control" value="${emp ? emp.fullName : ''}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Email <span class="required">*</span></label>
            <input type="email" id="efEmail" class="form-control" value="${emp ? emp.email : ''}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Phone</label>
            <input type="text" id="efPhone" class="form-control" value="${emp ? emp.phone : ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Gender</label>
            <select id="efGender" class="form-control">
              ${['Male', 'Female', 'Other'].map(g => `<option ${emp && emp.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Date of Birth</label>
            <input type="date" id="efDob" class="form-control" value="${emp ? emp.dob : '1992-05-15'}">
          </div>
          <div class="form-group">
            <label class="form-label">Joining Date</label>
            <input type="date" id="efJoin" class="form-control" value="${emp ? emp.joiningDate : new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-group">
            <label class="form-label">Department</label>
            <select id="efDept" class="form-control">
              ${depts.map(d => `<option ${emp && emp.department === d.name ? 'selected' : ''}>${d.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Designation</label>
            <select id="efDesig" class="form-control">
              ${desigs.map(d => `<option ${emp && emp.designation === d.title ? 'selected' : ''}>${d.title}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Employment Type</label>
            <select id="efType" class="form-control">
              ${['Full Time', 'Part Time', 'Contract', 'Intern'].map(t => `<option ${emp && emp.employmentType === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select id="efStatus" class="form-control">
              ${['Active', 'Probation', 'On Leave', 'Resigned', 'Terminated'].map(s => `<option ${emp && emp.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Annual Salary ($)</label>
            <input type="number" id="efSalary" class="form-control" value="${emp ? emp.salary : 75000}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Work Location</label>
            <input type="text" id="efLoc" class="form-control" value="${emp ? emp.workLocation : 'New York HQ'}">
          </div>
          <div class="form-group full-width">
            <label class="form-label">Address</label>
            <input type="text" id="efAddr" class="form-control" value="${emp ? emp.address : ''}">
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="EmployeesModule.save('${id || ''}')">Save Employee</button>
      `
    });
  }

  function save(id) {
    if (!Permissions.guard('employees', id ? 'edit' : 'create')) return;
    const fullName = document.getElementById('efName').value.trim();
    const email = document.getElementById('efEmail').value.trim();
    if (!fullName || !email) {
      App.toast('Name and Email are required.', 'error');
      return;
    }

    const payload = {
      fullName,
      email,
      phone: document.getElementById('efPhone').value.trim(),
      gender: document.getElementById('efGender').value,
      dob: document.getElementById('efDob').value,
      joiningDate: document.getElementById('efJoin').value,
      department: document.getElementById('efDept').value,
      designation: document.getElementById('efDesig').value,
      employmentType: document.getElementById('efType').value,
      status: document.getElementById('efStatus').value,
      salary: Number(document.getElementById('efSalary').value) || 0,
      workLocation: document.getElementById('efLoc').value.trim(),
      address: document.getElementById('efAddr').value.trim()
    };

    if (id) {
      Storage.update('employees', id, payload);
      Storage.addLog('Employee Updated', `Updated profile for ${fullName} (${id})`);
      App.toast('Employee updated successfully');
    } else {
      const created = Storage.create('employees', payload, 'EMP');
      Storage.addLog('Employee Added', `Added ${fullName} (${created.id})`);
      Storage.addNotification('New Employee Joined', `${fullName} joined ${payload.department}`, 'success');
      App.toast('Employee added successfully');
    }
    App.closeModal();
    render();
  }

  function remove(id) {
    if (!Permissions.guard('employees', 'delete')) return;
    const emp = Storage.getById('employees', id);
    App.confirmDialog('Delete Employee', `Are you sure you want to delete ${emp?.fullName || id}?`, () => {
      Storage.remove('employees', id);
      Storage.addLog('Employee Deleted', `Removed employee ${id}`);
      App.toast('Employee deleted', 'warning');
      render();
    });
  }

  function viewProfile(id) {
    const e = Storage.getById('employees', id);
    if (!e) return;
    const att = Storage.getAll('attendance').filter(a => a.empId === id);
    const leaves = Storage.getAll('leaves').filter(l => l.empId === id);
    const pays = Storage.getAll('payroll').filter(p => p.empId === id);
    const perfs = Storage.getAll('performance').filter(p => p.empId === id);
    const docs = Storage.getAll('documents').filter(d => d.empId === id);

    App.openModal({
      title: `Employee Profile - ${e.fullName}`,
      size: 'modal-lg',
      bodyHtml: `
        <div class="flex items-center gap-4 mb-4" style="padding-bottom:16px; border-bottom:1px solid var(--border-color);">
          <div class="user-avatar" style="width:60px; height:60px; font-size:20px;">${e.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
          <div>
            <h3 style="font-size:18px;">${e.fullName} <span class="badge badge-purple">${e.id}</span></h3>
            <p class="text-muted">${e.designation} &bull; ${e.department}</p>
            <div class="mt-2">${statusBadge(e.status)} <span class="badge badge-gray">${e.employmentType}</span></div>
          </div>
        </div>

        <div class="tabs-nav" id="empProfileTabs">
          <button class="tab-btn active" onclick="EmployeesModule.switchTab(this, 'tabOverview')">Overview</button>
          <button class="tab-btn" onclick="EmployeesModule.switchTab(this, 'tabPersonal')">Personal Info</button>
          <button class="tab-btn" onclick="EmployeesModule.switchTab(this, 'tabJob')">Job Info</button>
          <button class="tab-btn" onclick="EmployeesModule.switchTab(this, 'tabAtt')">Attendance (${att.length})</button>
          <button class="tab-btn" onclick="EmployeesModule.switchTab(this, 'tabLeave')">Leave (${leaves.length})</button>
          <button class="tab-btn" onclick="EmployeesModule.switchTab(this, 'tabPay')">Payroll (${pays.length})</button>
          <button class="tab-btn" onclick="EmployeesModule.switchTab(this, 'tabPerf')">Performance (${perfs.length})</button>
          <button class="tab-btn" onclick="EmployeesModule.switchTab(this, 'tabDocs')">Documents (${docs.length})</button>
        </div>

        <div id="tabOverview" class="emp-tab-pane">
          <div class="form-grid">
            <div><strong>Email:</strong> ${e.email}</div>
            <div><strong>Phone:</strong> ${e.phone}</div>
            <div><strong>Location:</strong> ${e.workLocation}</div>
            <div><strong>Joining Date:</strong> ${e.joiningDate}</div>
            <div><strong>Reporting Manager:</strong> ${e.reportingManager || '-'}</div>
            <div><strong>Annual Salary:</strong> ${App.formatCurrency(e.salary)}</div>
          </div>
        </div>
        <div id="tabPersonal" class="emp-tab-pane hidden">
          <div class="form-grid">
            <div><strong>Gender:</strong> ${e.gender}</div>
            <div><strong>Date of Birth:</strong> ${e.dob}</div>
            <div><strong>Address:</strong> ${e.address}</div>
            <div><strong>Emergency Contact:</strong> ${e.emergencyContact || '-'}</div>
          </div>
        </div>
        <div id="tabJob" class="emp-tab-pane hidden">
          <div class="form-grid">
            <div><strong>Employee ID:</strong> ${e.id}</div>
            <div><strong>Department:</strong> ${e.department}</div>
            <div><strong>Designation:</strong> ${e.designation}</div>
            <div><strong>Employment Type:</strong> ${e.employmentType}</div>
          </div>
        </div>
        <div id="tabAtt" class="emp-tab-pane hidden">
          ${att.length ? att.map(a => `<div class="widget-list-item mb-2"><span>${a.date} (${a.checkIn} - ${a.checkOut})</span><span class="badge badge-info">${a.status}</span></div>`).join('') : '<p class="text-muted">No attendance records.</p>'}
        </div>
        <div id="tabLeave" class="emp-tab-pane hidden">
          ${leaves.length ? leaves.map(l => `<div class="widget-list-item mb-2"><span>${l.leaveType}: ${l.startDate} to ${l.endDate}</span><span class="badge badge-warning">${l.status}</span></div>`).join('') : '<p class="text-muted">No leave history.</p>'}
        </div>
        <div id="tabPay" class="emp-tab-pane hidden">
          ${pays.length ? pays.map(p => `<div class="widget-list-item mb-2"><span>${p.month} - Net: ${App.formatCurrency(p.net)}</span><span class="badge badge-success">${p.status}</span></div>`).join('') : '<p class="text-muted">No payroll records.</p>'}
        </div>
        <div id="tabPerf" class="emp-tab-pane hidden">
          ${perfs.length ? perfs.map(p => `<div class="widget-list-item mb-2"><span>${p.cycle} - Score: ${p.overallScore}/5</span><span class="badge badge-purple">${p.reviewer}</span></div>`).join('') : '<p class="text-muted">No performance reviews.</p>'}
        </div>
        <div id="tabDocs" class="emp-tab-pane hidden">
          ${docs.length ? docs.map(d => `<div class="widget-list-item mb-2"><span>${d.title} (${d.category})</span><span class="text-sm text-muted">${d.uploadDate}</span></div>`).join('') : '<p class="text-muted">No documents.</p>'}
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    });
  }

  function switchTab(btn, paneId) {
    document.querySelectorAll('#empProfileTabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.emp-tab-pane').forEach(p => p.classList.add('hidden'));
    document.getElementById(paneId).classList.remove('hidden');
  }

  return { render, onSearch, onFilter, onSort, onPage, openForm, save, remove, viewProfile, switchTab };
})();
