const ReportsModule = (() => {
  let selectedReport = 'employees';

  function render() {
    if (!Permissions.guard('reports', 'view')) return;
    const scope = Permissions.getScope('reports');
    const allReportTypes = [
      { key: 'employees', label: 'Employee Directory Report', perm: 'employees' },
      { key: 'departments', label: 'Department Report', perm: 'departments' },
      { key: 'attendance', label: 'Attendance Report', perm: 'attendance' },
      { key: 'leaves', label: 'Leave Report', perm: 'leave' },
      { key: 'payroll', label: 'Payroll Report', perm: 'payroll' },
      { key: 'jobs', label: 'Recruitment Report', perm: 'recruitment' },
      { key: 'performance', label: 'Performance Report', perm: 'performance' },
      { key: 'expenses', label: 'Expense Report', perm: 'expenses' },
      { key: 'assets', label: 'Asset Report', perm: 'assets' }
    ];
    const reportTypes = allReportTypes.filter(r => Permissions.can(r.perm, 'view'));
    if (reportTypes.length && !reportTypes.some(r => r.key === selectedReport)) {
      selectedReport = reportTypes[0].key;
    }
    const data = Permissions.filterRecords(
      reportTypes.find(r => r.key === selectedReport)?.perm || 'employees',
      Storage.getAll(selectedReport)
    );

    const headers = data.length ? Object.keys(data[0]).slice(0, 6) : [];

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Reports &amp; Analytics</h2>
          <p>Generate, print, and export CSV reports from live LocalStorage data</p>
        </div>
        <div class="module-header-actions">
          <select class="filter-select" onchange="ReportsModule.onSelect(this.value)">
            ${reportTypes.map(r => `<option value="${r.key}" ${selectedReport === r.key ? 'selected' : ''}>${r.label}</option>`).join('')}
          </select>
          <button class="btn btn-secondary" onclick="window.print()"><i class="fa-solid fa-print"></i> Print</button>
          <button class="btn btn-primary" onclick="ReportsModule.exportCSV()"><i class="fa-solid fa-download"></i> Export CSV</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>${reportTypes.find(r => r.key === selectedReport).label} (${data.length} records)</h3></div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${data.slice(0, 25).map(row => `
                <tr>${headers.map(h => `<td>${row[h] ?? '-'}</td>`).join('')}</tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function onSelect(val) { selectedReport = val; render(); }

  function exportCSV() {
    const data = Storage.getAll(selectedReport);
    if (!data.length) return App.toast('No data to export', 'warning');
    const keys = Object.keys(data[0]);
    const csv = [keys.join(','), ...data.map(row => keys.map(k => `"${String(row[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexushr_${selectedReport}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    App.toast('CSV exported successfully');
  }

  return { render, onSelect, exportCSV };
})();
