const LeaveModule = (() => {
  let state = { search: '', status: 'All', page: 1, pageSize: 10 };

  function render() {
    if (!Permissions.guard('leave', 'view')) return;
    const canApprove = Permissions.can('leave', 'approve');
    const canDelete = Permissions.can('leave', 'delete');
    const canCreate = Permissions.can('leave', 'create');

    let scoped = Permissions.filterRecords('leave', Storage.getAll('leaves'));
    if (state.search) {
      const q = state.search.toLowerCase();
      scoped = scoped.filter(l => ['empName', 'leaveType', 'department'].some(f => String(l[f] || '').toLowerCase().includes(q)));
    }
    if (state.status !== 'All') scoped = scoped.filter(l => l.status === state.status);
    scoped.sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)));

    const total = scoped.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    const safePage = Math.min(Math.max(1, state.page), totalPages);
    const start = (safePage - 1) * state.pageSize;
    const res = { items: scoped.slice(start, start + state.pageSize), total, page: safePage, pageSize: state.pageSize };

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Leave Management</h2>
          <p>Apply for leave, track balances, and manage approvals</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-primary" onclick="LeaveModule.openForm()">
            <i class="fa-solid fa-calendar-plus"></i> Apply for Leave
          </button>
        </div>
      </div>

      <div class="card">
        <div class="filters-bar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" placeholder="Search employee or leave type..." value="${state.search}" oninput="LeaveModule.onSearch(this.value)">
          </div>
          <select class="filter-select" onchange="LeaveModule.onFilter(this.value)">
            <option value="All">All Statuses</option>
            ${['Pending', 'Approved', 'Rejected', 'Cancelled'].map(s => `<option ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Employee</th>
                <th>Leave Type</th>
                <th>Duration</th>
                <th>Days</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${res.items.map(l => `
                <tr>
                  <td class="font-semibold">${l.id}</td>
                  <td><div class="font-semibold">${l.empName}</div><div class="text-sm text-muted">${l.department}</div></td>
                  <td>${l.leaveType}</td>
                  <td>${l.startDate} to ${l.endDate}</td>
                  <td>${l.totalDays}</td>
                  <td>${l.reason}</td>
                  <td>${leaveBadge(l.status)}</td>
                  <td>
                    <div class="flex gap-2">
                      ${canApprove && l.status === 'Pending' ? `
                        <button class="btn btn-sm btn-success" onclick="LeaveModule.updateStatus('${l.id}', 'Approved')">Approve</button>
                        <button class="btn btn-sm btn-danger" onclick="LeaveModule.updateStatus('${l.id}', 'Rejected')">Reject</button>
                      ` : ''}
                      ${canDelete ? `<button class="btn-icon delete" onclick="LeaveModule.remove('${l.id}')"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${App.renderPagination(res.total, res.page, res.pageSize, 'LeaveModule.onPage')}
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function leaveBadge(s) {
    const map = { Approved: 'badge-success', Pending: 'badge-warning', Rejected: 'badge-danger', Cancelled: 'badge-gray' };
    return `<span class="badge ${map[s] || 'badge-gray'}">${s}</span>`;
  }

  function onSearch(v) { state.search = v; state.page = 1; render(); }
  function onFilter(v) { state.status = v; state.page = 1; render(); }
  function onPage(p) { state.page = p; render(); }

  function openForm(defaultEmpId = '') {
    const emps = Storage.getAll('employees');
    const user = Auth.getCurrentUser();
    const selectedId = defaultEmpId || user.empId;

    App.openModal({
      title: 'Apply for Leave',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Employee</label>
            <select id="lfEmp" class="form-control">
              ${emps.map(e => `<option value="${e.id}" ${e.id === selectedId ? 'selected' : ''}>${e.fullName}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Leave Type</label>
            <select id="lfType" class="form-control">
              ${['Casual Leave', 'Sick Leave', 'Earned Leave', 'Paid Leave', 'Unpaid Leave', 'Maternity Leave', 'Paternity Leave'].map(t => `<option>${t}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Start Date</label>
            <input type="date" id="lfStart" class="form-control" value="${new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-group">
            <label class="form-label">End Date</label>
            <input type="date" id="lfEnd" class="form-control" value="${new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-group full-width">
            <label class="form-label">Reason <span class="required">*</span></label>
            <textarea id="lfReason" class="form-control" placeholder="Reason for leave..."></textarea>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="LeaveModule.save()">Submit Request</button>
      `
    });
  }

  function save() {
    const empId = document.getElementById('lfEmp').value;
    const emp = Storage.getById('employees', empId);
    const start = document.getElementById('lfStart').value;
    const end = document.getElementById('lfEnd').value;
    const reason = document.getElementById('lfReason').value.trim();
    if (!reason) return App.toast('Please enter a reason', 'error');

    const diff = Math.max(1, Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1);
    Storage.create('leaves', {
      empId,
      empName: emp ? emp.fullName : empId,
      department: emp ? emp.department : '-',
      leaveType: document.getElementById('lfType').value,
      startDate: start,
      endDate: end,
      totalDays: diff,
      reason,
      status: 'Pending',
      approver: 'Sophia Chen'
    }, 'LVE');

    Storage.addLog('Leave Applied', `${emp?.fullName} applied for ${diff} day(s)`);
    App.toast('Leave request submitted');
    App.closeModal();
    render();
  }

  function updateStatus(id, status) {
    if (!Permissions.guard('leave', status === 'Approved' ? 'approve' : 'reject')) return;
    const l = Storage.update('leaves', id, { status });
    Storage.addLog(`Leave ${status}`, `${l.empName}'s leave (${id}) was ${status.toLowerCase()}`);
    Storage.addNotification(`Leave ${status}`, `${l.empName}'s ${l.leaveType} has been ${status.toLowerCase()}.`, status === 'Approved' ? 'success' : 'error');
    App.toast(`Leave ${status.toLowerCase()}`);
    render();
  }

  function remove(id) {
    if (!Permissions.guard('leave', 'delete')) return;
    App.confirmDialog('Delete Leave Request', 'Delete this leave request?', () => {
      Storage.remove('leaves', id);
      App.toast('Leave request deleted', 'warning');
      render();
    });
  }

  return { render, onSearch, onFilter, onPage, openForm, save, updateStatus, remove };
})();
