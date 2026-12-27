const AttendanceModule = (() => {
  let state = { search: '', status: 'All', page: 1, pageSize: 10 };

  function render() {
    if (!Permissions.guard('attendance', 'view')) return;
    const user = Auth.getCurrentUser();
    const canCreate = Permissions.can('attendance', 'create');
    const canEdit = Permissions.can('attendance', 'edit');
    const canDelete = Permissions.can('attendance', 'delete');

    let scoped = Permissions.filterRecords('attendance', Storage.getAll('attendance'));
    if (state.search) {
      const q = state.search.toLowerCase();
      scoped = scoped.filter(a => ['empId', 'empName', 'department', 'date'].some(f => String(a[f] || '').toLowerCase().includes(q)));
    }
    if (state.status !== 'All') scoped = scoped.filter(a => a.status === state.status);
    scoped.sort((a, b) => String(b.date).localeCompare(String(a.date)));

    const total = scoped.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    const safePage = Math.min(Math.max(1, state.page), totalPages);
    const start = (safePage - 1) * state.pageSize;
    const res = { items: scoped.slice(start, start + state.pageSize), total, page: safePage, pageSize: state.pageSize };

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Attendance Management</h2>
          <p>Track daily check-ins, working hours, late arrivals, and overtime</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-success" onclick="AttendanceModule.quickCheckIn('${user.empId}', '${user.name}', '${user.department}')">
            <i class="fa-solid fa-right-to-bracket"></i> Check In Now
          </button>
          <button class="btn btn-warning" onclick="AttendanceModule.quickCheckOut('${user.empId}')">
            <i class="fa-solid fa-right-from-bracket"></i> Check Out Now
          </button>
          ${canCreate ? `<button class="btn btn-primary" onclick="AttendanceModule.openForm()">
            <i class="fa-solid fa-plus"></i> Mark Attendance
          </button>` : ''}
        </div>
      </div>

      <div class="card">
        <div class="filters-bar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" placeholder="Search employee, ID, or date..." value="${state.search}" oninput="AttendanceModule.onSearch(this.value)">
          </div>
          <select class="filter-select" onchange="AttendanceModule.onFilter(this.value)">
            <option value="All">All Statuses</option>
            ${['Present', 'Absent', 'Late', 'Half Day', 'On Leave', 'Holiday'].map(s => `<option ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Hours</th>
                <th>Overtime</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${res.items.map(a => `
                <tr>
                  <td class="font-semibold">${a.date}</td>
                  <td><div class="font-semibold">${a.empName}</div><div class="text-sm text-muted">${a.empId}</div></td>
                  <td>${a.department}</td>
                  <td>${a.checkIn}</td>
                  <td>${a.checkOut}</td>
                  <td>${a.workingHours} hrs</td>
                  <td>${a.overtime} hrs</td>
                  <td>${attBadge(a.status)}</td>
                  <td>
                    <div class="flex gap-2">
                      ${canEdit ? `<button class="btn-icon" onclick="AttendanceModule.openForm('${a.id}')"><i class="fa-regular fa-pen-to-square"></i></button>` : ''}
                      ${canDelete ? `<button class="btn-icon delete" onclick="AttendanceModule.remove('${a.id}')"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${App.renderPagination(res.total, res.page, res.pageSize, 'AttendanceModule.onPage')}
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function attBadge(s) {
    const map = { Present: 'badge-success', Late: 'badge-warning', Absent: 'badge-danger', 'Half Day': 'badge-info', 'On Leave': 'badge-purple', Holiday: 'badge-gray' };
    return `<span class="badge ${map[s] || 'badge-gray'}">${s}</span>`;
  }

  function quickCheckIn(empId, empName, department) {
    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toTimeString().slice(0, 5);
    const existing = Storage.getAll('attendance').find(a => a.empId === empId && a.date === today);
    if (existing) {
      App.toast('Already checked in today!', 'warning');
      return;
    }
    const isLate = now > '09:15';
    Storage.create('attendance', {
      empId, empName, department, date: today, checkIn: now, checkOut: '-', workingHours: '0', overtime: '0', status: isLate ? 'Late' : 'Present'
    }, 'ATT');
    Storage.addLog('Attendance Marked', `${empName} checked in at ${now}`);
    App.toast(`Checked in at ${now}`);
    if (document.getElementById('mainContent').innerHTML.includes('Attendance Management')) render();
  }

  function quickCheckOut(empId) {
    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toTimeString().slice(0, 5);
    const existing = Storage.getAll('attendance').find(a => a.empId === empId && a.date === today);
    if (!existing) {
      App.toast('No check-in found for today.', 'error');
      return;
    }
    Storage.update('attendance', existing.id, { checkOut: now, workingHours: '8.5' });
    App.toast(`Checked out at ${now}`);
    if (document.getElementById('mainContent').innerHTML.includes('Attendance Management')) render();
  }

  function onSearch(v) { state.search = v; state.page = 1; render(); }
  function onFilter(v) { state.status = v; state.page = 1; render(); }
  function onPage(p) { state.page = p; render(); }

  function openForm(id = null) {
    if (!Permissions.guard('attendance', id ? 'edit' : 'create')) return;
    const a = id ? Storage.getById('attendance', id) : null;
    const emps = Storage.getAll('employees');
    App.openModal({
      title: a ? 'Edit Attendance' : 'Mark Attendance',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Employee</label>
            <select id="afEmp" class="form-control">
              ${emps.map(e => `<option value="${e.id}" ${a && a.empId === e.id ? 'selected' : ''}>${e.fullName} (${e.id})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Date</label>
            <input type="date" id="afDate" class="form-control" value="${a ? a.date : new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-group">
            <label class="form-label">Check In</label>
            <input type="time" id="afIn" class="form-control" value="${a && a.checkIn !== '-' ? a.checkIn : '09:00'}">
          </div>
          <div class="form-group">
            <label class="form-label">Check Out</label>
            <input type="time" id="afOut" class="form-control" value="${a && a.checkOut !== '-' ? a.checkOut : '18:00'}">
          </div>
          <div class="form-group">
            <label class="form-label">Working Hours</label>
            <input type="number" step="0.5" id="afHrs" class="form-control" value="${a ? a.workingHours : '9'}">
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select id="afStatus" class="form-control">
              ${['Present', 'Absent', 'Late', 'Half Day', 'On Leave', 'Holiday'].map(s => `<option ${a && a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="AttendanceModule.save('${id || ''}')">Save</button>
      `
    });
  }

  function save(id) {
    if (!Permissions.guard('attendance', id ? 'edit' : 'create')) return;
    const empId = document.getElementById('afEmp').value;
    const emp = Storage.getById('employees', empId);
    const payload = {
      empId,
      empName: emp ? emp.fullName : empId,
      department: emp ? emp.department : '-',
      date: document.getElementById('afDate').value,
      checkIn: document.getElementById('afIn').value,
      checkOut: document.getElementById('afOut').value,
      workingHours: document.getElementById('afHrs').value,
      overtime: Number(document.getElementById('afHrs').value) > 8 ? String((Number(document.getElementById('afHrs').value) - 8).toFixed(1)) : '0',
      status: document.getElementById('afStatus').value
    };
    if (id) {
      Storage.update('attendance', id, payload);
      App.toast('Attendance updated');
    } else {
      Storage.create('attendance', payload, 'ATT');
      App.toast('Attendance recorded');
    }
    App.closeModal();
    render();
  }

  function remove(id) {
    App.confirmDialog('Delete Record', 'Delete this attendance record?', () => {
      Storage.remove('attendance', id);
      App.toast('Attendance deleted', 'warning');
      render();
    });
  }

  return { render, onSearch, onFilter, onPage, openForm, save, remove, quickCheckIn, quickCheckOut };
})();
