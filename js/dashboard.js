const DashboardModule = (() => {
  function render() {
    if (!Permissions.guard('dashboard', 'view')) return;

    const employees = Permissions.filterRecords('employees', Storage.getAll('employees'));
    const departments = Storage.getAll('departments');
    const attendance = Permissions.filterRecords('attendance', Storage.getAll('attendance'));
    const leaves = Permissions.filterRecords('leave', Storage.getAll('leaves'));
    const payroll = Permissions.can('payroll', 'view') ? Storage.getAll('payroll') : [];
    const jobs = Permissions.can('recruitment', 'view') ? Storage.getAll('jobs') : [];
    const logs = Storage.getAll('logs');
    const events = Storage.getAll('events');
    const announcements = Storage.getAll('announcements');

    const totalEmps = employees.length;
    const activeEmps = employees.filter(e => e.status === 'Active').length;
    const onLeaveEmps = employees.filter(e => e.status === 'On Leave').length;
    const presentToday = attendance.filter(a => a.status === 'Present' || a.status === 'Late').length;
    const absentToday = attendance.filter(a => a.status === 'Absent').length;
    const pendingLeaves = leaves.filter(l => l.status === 'Pending').length;
    const monthlyPayroll = payroll.reduce((sum, p) => sum + (Number(p.net) || 0), 0);
    const openJobs = jobs.filter(j => j.status === 'Open').length;

    const canPayroll = Permissions.can('payroll', 'view');
    const canRecruit = Permissions.can('recruitment', 'view');
    const canCreateEmp = Permissions.can('employees', 'create');
    const canCreateLeave = Permissions.can('leave', 'create');
    const canCreatePayroll = Permissions.can('payroll', 'create');
    const canCreateJob = Permissions.can('recruitment', 'create');

    const currentMonth = new Date().getMonth();
    const birthdays = employees.filter(e => e.dob && new Date(e.dob).getMonth() === currentMonth).slice(0, 4);
    const recentHires = [...employees].sort((a, b) => (b.joiningDate || '').localeCompare(a.joiningDate || '')).slice(0, 4);

    const html = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-info">
            <h3>Total Employees</h3>
            <div class="kpi-value">${totalEmps}</div>
            <div class="kpi-sub"><span style="color:var(--success);"><i class="fa-solid fa-arrow-up"></i> ${activeEmps} Active</span></div>
          </div>
          <div class="kpi-icon purple"><i class="fa-solid fa-users"></i></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-info">
            <h3>Present / Absent</h3>
            <div class="kpi-value">${presentToday} / ${absentToday}</div>
            <div class="kpi-sub">${onLeaveEmps} currently on leave</div>
          </div>
          <div class="kpi-icon green"><i class="fa-solid fa-user-check"></i></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-info">
            <h3>Pending Leaves</h3>
            <div class="kpi-value">${pendingLeaves}</div>
            <div class="kpi-sub">Awaiting approval</div>
          </div>
          <div class="kpi-icon orange"><i class="fa-solid fa-calendar-clock"></i></div>
        </div>
        ${canPayroll ? `
        <div class="kpi-card">
          <div class="kpi-info">
            <h3>Monthly Payroll</h3>
            <div class="kpi-value">${App.formatCurrency(monthlyPayroll)}</div>
            <div class="kpi-sub">${payroll.length} records processed</div>
          </div>
          <div class="kpi-icon blue"><i class="fa-solid fa-money-bill-wave"></i></div>
        </div>` : ''}
        ${canRecruit ? `
        <div class="kpi-card">
          <div class="kpi-info">
            <h3>Open Positions</h3>
            <div class="kpi-value">${openJobs}</div>
            <div class="kpi-sub">${Storage.getAll('candidates').length} active candidates</div>
          </div>
          <div class="kpi-icon teal"><i class="fa-solid fa-briefcase"></i></div>
        </div>` : ''}
      </div>

      <div class="charts-grid">
        <div class="chart-card">
          <div class="chart-card-header">
            <h3><i class="fa-solid fa-chart-line" style="color:var(--primary); margin-right:6px;"></i> Employee Growth</h3>
          </div>
          <div class="chart-container"><canvas id="empGrowthChart"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <h3><i class="fa-solid fa-building" style="color:var(--info); margin-right:6px;"></i> Department Distribution</h3>
          </div>
          <div class="chart-container"><canvas id="deptDistChart"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <h3><i class="fa-solid fa-money-check-dollar" style="color:var(--success); margin-right:6px;"></i> Monthly Payroll Trend</h3>
          </div>
          <div class="chart-container"><canvas id="payrollChart"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <h3><i class="fa-solid fa-chart-pie" style="color:var(--warning); margin-right:6px;"></i> Employee Status</h3>
          </div>
          <div class="chart-container"><canvas id="statusChart"></canvas></div>
        </div>
      </div>

      <div class="widgets-grid">
        <div class="widget-card">
          <div class="widget-header">
            <h3><i class="fa-solid fa-bolt" style="color:var(--warning);"></i> Quick Actions</h3>
          </div>
          <div class="quick-actions-grid">
            ${canCreateEmp ? `<button class="quick-action-btn" onclick="App.navigate('employees')"><i class="fa-solid fa-user-plus"></i> Add Employee</button>` : ''}
            ${canCreateLeave ? `<button class="quick-action-btn" onclick="App.navigate('leave')"><i class="fa-solid fa-calendar-plus"></i> Leave Requests</button>` : ''}
            ${canCreatePayroll ? `<button class="quick-action-btn" onclick="App.navigate('payroll')"><i class="fa-solid fa-file-invoice-dollar"></i> Run Payroll</button>` : ''}
            ${canCreateJob ? `<button class="quick-action-btn" onclick="App.navigate('recruitment')"><i class="fa-solid fa-briefcase"></i> Post Job</button>` : ''}
            <button class="quick-action-btn" onclick="App.navigate('selfservice')"><i class="fa-solid fa-user-check"></i> Self-Service</button>
          </div>
        </div>

        <div class="widget-card">
          <div class="widget-header">
            <h3><i class="fa-solid fa-user-clock" style="color:var(--primary);"></i> Recent Joinings</h3>
          </div>
          <div class="widget-list">
            ${recentHires.map(e => `
              <div class="widget-list-item">
                <div>
                  <div class="font-semibold">${e.fullName}</div>
                  <div class="text-sm text-muted">${e.designation} &bull; ${e.department}</div>
                </div>
                <span class="badge badge-info">${e.joiningDate}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="widget-card">
          <div class="widget-header">
            <h3><i class="fa-solid fa-cake-candles" style="color:var(--danger);"></i> Birthdays &amp; Events</h3>
          </div>
          <div class="widget-list">
            ${birthdays.map(b => `
              <div class="widget-list-item">
                <div>
                  <div class="font-semibold">${b.fullName}</div>
                  <div class="text-sm text-muted">Birthday &bull; ${b.department}</div>
                </div>
                <span class="badge badge-purple">${b.dob.slice(5)}</span>
              </div>
            `).join('')}
            ${events.slice(0, 2).map(ev => `
              <div class="widget-list-item">
                <div>
                  <div class="font-semibold">${ev.title}</div>
                  <div class="text-sm text-muted">${ev.type}</div>
                </div>
                <span class="badge badge-success">${ev.date}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="widget-card">
          <div class="widget-header">
            <h3><i class="fa-solid fa-bullhorn" style="color:var(--primary);"></i> Company Announcements</h3>
          </div>
          <div class="widget-list">
            ${announcements.slice(0, 3).map(a => `
              <div class="widget-list-item" style="flex-direction: column; align-items: flex-start;">
                <div class="flex justify-between w-full">
                  <span class="font-semibold">${a.title}</span>
                  <span class="text-sm text-muted">${a.date}</span>
                </div>
                <p class="text-sm text-muted mt-2">${a.content}</p>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="widget-card">
          <div class="widget-header">
            <h3><i class="fa-solid fa-clock-rotate-left" style="color:var(--info);"></i> Recent Activity Logs</h3>
          </div>
          <div class="widget-list">
            ${logs.slice(0, 4).map(l => `
              <div class="widget-list-item">
                <div>
                  <div class="font-semibold">${l.action}</div>
                  <div class="text-sm text-muted">${l.details}</div>
                </div>
                <span class="text-sm text-muted">${l.actor}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('mainContent').innerHTML = html;
    initCharts(employees, departments, monthlyPayroll);
  }

  function initCharts(employees, departments, monthlyPayroll) {
    // 1. Employee Growth
    const ctx1 = document.getElementById('empGrowthChart');
    if (ctx1) {
      App.registerChart(new Chart(ctx1, {
        type: 'line',
        data: {
          labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          datasets: [{
            label: 'Total Employees',
            data: [38, 40, 43, 46, 48, employees.length],
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79, 70, 229, 0.1)',
            fill: true,
            tension: 0.35
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
      }));
    }

    // 2. Department Distribution
    const ctx2 = document.getElementById('deptDistChart');
    if (ctx2) {
      const deptCounts = departments.map(d => employees.filter(e => e.department === d.name).length);
      App.registerChart(new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: departments.map(d => d.name),
          datasets: [{
            label: 'Employees',
            data: deptCounts,
            backgroundColor: '#3b82f6',
            borderRadius: 6
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
      }));
    }

    // 3. Monthly Payroll
    const ctx3 = document.getElementById('payrollChart');
    if (ctx3) {
      App.registerChart(new Chart(ctx3, {
        type: 'bar',
        data: {
          labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          datasets: [{
            label: 'Payroll ($)',
            data: [monthlyPayroll * 0.88, monthlyPayroll * 0.91, monthlyPayroll * 0.94, monthlyPayroll * 0.96, monthlyPayroll * 0.98, monthlyPayroll],
            backgroundColor: '#10b981',
            borderRadius: 6
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
      }));
    }

    // 4. Status Distribution
    const ctx4 = document.getElementById('statusChart');
    if (ctx4) {
      const statuses = ['Active', 'Probation', 'On Leave', 'Resigned', 'Terminated'];
      const counts = statuses.map(s => employees.filter(e => e.status === s).length);
      App.registerChart(new Chart(ctx4, {
        type: 'doughnut',
        data: {
          labels: statuses,
          datasets: [{
            data: counts,
            backgroundColor: ['#10b981', '#f59e0b', '#3b82f6', '#64748b', '#ef4444']
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      }));
    }
  }

  return { render };
})();
