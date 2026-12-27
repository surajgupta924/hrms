const SelfServiceModule = (() => {
  function render() {
    const user = Auth.getCurrentUser();
    const emp = Storage.getAll('employees').find(e => e.id === user.empId || e.email === user.email) || Storage.getAll('employees')[0];
    const myLeaves = Storage.getAll('leaves').filter(l => l.empId === emp.id);
    const myPays = Storage.getAll('payroll').filter(p => p.empId === emp.id);
    const myTasks = Storage.getAll('tasks').filter(t => t.assigneeId === emp.id);
    const announcements = Storage.getAll('announcements');

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Employee Self-Service Portal</h2>
          <p>Welcome back, ${emp.fullName} (${emp.id})</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-success" onclick="AttendanceModule.quickCheckIn('${emp.id}', '${emp.fullName}', '${emp.department}')">
            <i class="fa-solid fa-right-to-bracket"></i> Check In
          </button>
          <button class="btn btn-warning" onclick="AttendanceModule.quickCheckOut('${emp.id}')">
            <i class="fa-solid fa-right-from-bracket"></i> Check Out
          </button>
          <button class="btn btn-primary" onclick="LeaveModule.openForm('${emp.id}')">
            <i class="fa-solid fa-calendar-plus"></i> Apply Leave
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-info"><h3>Casual Leave Balance</h3><div class="kpi-value">10 Days</div><div class="kpi-sub">Out of 12 annual</div></div>
          <div class="kpi-icon purple"><i class="fa-solid fa-umbrella-beach"></i></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-info"><h3>Sick Leave Balance</h3><div class="kpi-value">8 Days</div><div class="kpi-sub">Out of 10 annual</div></div>
          <div class="kpi-icon green"><i class="fa-solid fa-notes-medical"></i></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-info"><h3>My Assigned Tasks</h3><div class="kpi-value">${myTasks.length}</div><div class="kpi-sub">Active deliverables</div></div>
          <div class="kpi-icon blue"><i class="fa-solid fa-list-check"></i></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-info"><h3>Latest Net Pay</h3><div class="kpi-value">${myPays[0] ? App.formatCurrency(myPays[0].net) : '$0'}</div><div class="kpi-sub">${myPays[0] ? myPays[0].month : 'N/A'}</div></div>
          <div class="kpi-icon teal"><i class="fa-solid fa-money-check-dollar"></i></div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="card">
          <div class="card-header">
            <h3>My Profile</h3>
            <button class="btn btn-sm btn-secondary" onclick="EmployeesModule.openForm('${emp.id}')">Edit Details</button>
          </div>
          <div class="card-body">
            <div class="form-grid">
              <div><strong>Name:</strong> ${emp.fullName}</div>
              <div><strong>Employee ID:</strong> ${emp.id}</div>
              <div><strong>Department:</strong> ${emp.department}</div>
              <div><strong>Designation:</strong> ${emp.designation}</div>
              <div><strong>Email:</strong> ${emp.email}</div>
              <div><strong>Phone:</strong> ${emp.phone}</div>
              <div><strong>Location:</strong> ${emp.workLocation}</div>
              <div><strong>Joining Date:</strong> ${emp.joiningDate}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3>My Payslips</h3></div>
          <div class="card-body">
            ${myPays.length ? myPays.map(p => `
              <div class="widget-list-item mb-2">
                <div>
                  <div class="font-semibold">${p.month}</div>
                  <div class="text-sm text-muted">Net: ${App.formatCurrency(p.net)}</div>
                </div>
                <button class="btn btn-sm btn-secondary" onclick="PayrollModule.viewPayslip('${p.id}')">
                  <i class="fa-solid fa-print"></i> Payslip
                </button>
              </div>
            `).join('') : '<p class="text-muted">No payslips generated yet.</p>'}
          </div>
        </div>
      </div>

      <div class="charts-grid mt-4">
        <div class="card">
          <div class="card-header"><h3>My Leave Requests</h3></div>
          <div class="card-body">
            ${myLeaves.length ? myLeaves.map(l => `
              <div class="widget-list-item mb-2">
                <div>
                  <div class="font-semibold">${l.leaveType}</div>
                  <div class="text-sm text-muted">${l.startDate} to ${l.endDate} (${l.totalDays} days)</div>
                </div>
                <span class="badge ${l.status === 'Approved' ? 'badge-success' : l.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}">${l.status}</span>
              </div>
            `).join('') : '<p class="text-muted">No leave requests.</p>'}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3>Company Announcements</h3></div>
          <div class="card-body">
            ${announcements.map(a => `
              <div class="widget-list-item mb-2" style="flex-direction:column; align-items:flex-start;">
                <div class="font-semibold">${a.title}</div>
                <div class="text-sm text-muted">${a.content}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  return { render };
})();
