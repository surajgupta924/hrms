const PayrollModule = (() => {
  let state = { search: '', status: 'All', page: 1, pageSize: 10 };

  function render() {
    if (!Permissions.guard('payroll', 'view')) return;
    const canCreate = Permissions.can('payroll', 'create');
    const canApprove = Permissions.can('payroll', 'approve');
    const canDelete = Permissions.can('payroll', 'delete');
    const res = Storage.query('payroll', {
      search: state.search,
      searchFields: ['empName', 'empId', 'department', 'month'],
      filters: { status: state.status },
      sortBy: 'id',
      sortDir: 'desc',
      page: state.page,
      pageSize: state.pageSize
    });

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Payroll &amp; Salary Management</h2>
          <p>Illustrative demo payroll calculations, salary records, and printable payslips</p>
        </div>
        <div class="module-header-actions">
          ${canCreate ? `<button class="btn btn-primary" onclick="PayrollModule.openForm()">
            <i class="fa-solid fa-plus"></i> Generate Payroll
          </button>` : ''}
        </div>
      </div>

      <div class="card">
        <div class="filters-bar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" placeholder="Search employee or month..." value="${state.search}" oninput="PayrollModule.onSearch(this.value)">
          </div>
          <select class="filter-select" onchange="PayrollModule.onFilter(this.value)">
            <option value="All">All Statuses</option>
            <option value="Paid" ${state.status === 'Paid' ? 'selected' : ''}>Paid</option>
            <option value="Pending" ${state.status === 'Pending' ? 'selected' : ''}>Pending</option>
          </select>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Employee</th>
                <th>Month</th>
                <th>Gross Salary</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${res.items.map(p => `
                <tr>
                  <td class="font-semibold">${p.id}</td>
                  <td><div class="font-semibold">${p.empName}</div><div class="text-sm text-muted">${p.department}</div></td>
                  <td>${p.month}</td>
                  <td>${App.formatCurrency(p.gross)}</td>
                  <td style="color:var(--danger);">-${App.formatCurrency(p.deductions)}</td>
                  <td class="font-bold" style="color:var(--success);">${App.formatCurrency(p.net)}</td>
                  <td><span class="badge ${p.status === 'Paid' ? 'badge-success' : 'badge-warning'}">${p.status}</span></td>
                  <td>
                    <div class="flex gap-2">
                      <button class="btn btn-sm btn-secondary" onclick="PayrollModule.viewPayslip('${p.id}')"><i class="fa-solid fa-file-invoice"></i> Payslip</button>
                      ${canApprove && p.status === 'Pending' ? `<button class="btn btn-sm btn-success" onclick="PayrollModule.markPaid('${p.id}')">Mark Paid</button>` : ''}
                      ${canDelete ? `<button class="btn-icon delete" onclick="PayrollModule.remove('${p.id}')"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${App.renderPagination(res.total, res.page, res.pageSize, 'PayrollModule.onPage')}
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function onSearch(v) { state.search = v; state.page = 1; render(); }
  function onFilter(v) { state.status = v; state.page = 1; render(); }
  function onPage(p) { state.page = p; render(); }

  function openForm() {
    if (!Permissions.guard('payroll', 'create')) return;
    const emps = Storage.getAll('employees');
    App.openModal({
      title: 'Generate Monthly Payroll',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Employee</label>
            <select id="pfEmp" class="form-control">
              ${emps.map(e => `<option value="${e.id}">${e.fullName} (${App.formatCurrency(e.salary)}/yr)</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Month</label>
            <input type="month" id="pfMonth" class="form-control" value="${new Date().toISOString().slice(0, 7)}">
          </div>
          <div class="form-group">
            <label class="form-label">Bonus ($)</label>
            <input type="number" id="pfBonus" class="form-control" value="0">
          </div>
          <div class="form-group">
            <label class="form-label">Incentives ($)</label>
            <input type="number" id="pfInc" class="form-control" value="0">
          </div>
        </div>
        <p class="text-sm text-muted mt-4">Note: Calculations use illustrative demo formulas (50% Basic, 20% HRA, 30% Allowances, 12% PF, 8% TDS).</p>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="PayrollModule.save()">Generate</button>
      `
    });
  }

  function save() {
    const empId = document.getElementById('pfEmp').value;
    const emp = Storage.getById('employees', empId);
    const monthly = Math.round((emp.salary || 60000) / 12);
    const basic = Math.round(monthly * 0.5);
    const hra = Math.round(monthly * 0.2);
    const conveyance = Math.round(monthly * 0.1);
    const medical = Math.round(monthly * 0.1);
    const special = Math.round(monthly * 0.1);
    const bonus = Number(document.getElementById('pfBonus').value) || 0;
    const incentives = Number(document.getElementById('pfInc').value) || 0;
    const pf = Math.round(basic * 0.12);
    const pt = 200;
    const tds = Math.round(monthly * 0.08);
    const gross = basic + hra + conveyance + medical + special + bonus + incentives;
    const deductions = pf + pt + tds;
    const net = gross - deductions;

    Storage.create('payroll', {
      empId, empName: emp.fullName, department: emp.department,
      month: document.getElementById('pfMonth').value,
      basic, hra, conveyance, medical, special, bonus, incentives,
      pf, pt, tds, otherDed: 0, gross, deductions, net,
      status: 'Pending', paidDate: '-'
    }, 'PAY');

    Storage.addLog('Payroll Generated', `Generated payroll for ${emp.fullName}`);
    App.toast('Payroll record generated');
    App.closeModal();
    render();
  }

  function markPaid(id) {
    if (!Permissions.guard('payroll', 'approve')) return;
    const p = Storage.update('payroll', id, { status: 'Paid', paidDate: new Date().toISOString().split('T')[0] });
    Storage.addLog('Salary Paid', `Marked ${p.empName} (${p.month}) as Paid`);
    App.toast('Salary marked as Paid');
    render();
  }

  function viewPayslip(id) {
    const p = Storage.getById('payroll', id);
    if (!p) return;
    App.openModal({
      title: `Payslip - ${p.empName} (${p.month})`,
      size: 'modal-lg',
      bodyHtml: `
        <div id="printablePayslip" style="padding: 16px; border: 1px solid var(--border-color); border-radius: 8px;">
          <div class="flex justify-between items-center mb-4" style="border-bottom: 2px solid var(--primary); padding-bottom: 12px;">
            <div>
              <h2 style="color: var(--primary);">NexusHR Enterprise Inc.</h2>
              <p class="text-sm text-muted">Illustrative Demo Payslip &bull; ${p.month}</p>
            </div>
            <div style="text-align:right;">
              <div class="font-bold">${p.empName}</div>
              <div class="text-sm text-muted">${p.empId} &bull; ${p.department}</div>
            </div>
          </div>
          <div class="form-grid">
            <div>
              <h4 class="mb-2">Earnings</h4>
              <div class="flex justify-between mb-2"><span>Basic Salary:</span><span>${App.formatCurrency(p.basic)}</span></div>
              <div class="flex justify-between mb-2"><span>HRA:</span><span>${App.formatCurrency(p.hra)}</span></div>
              <div class="flex justify-between mb-2"><span>Conveyance &amp; Medical:</span><span>${App.formatCurrency(p.conveyance + p.medical)}</span></div>
              <div class="flex justify-between mb-2"><span>Special &amp; Bonus:</span><span>${App.formatCurrency(p.special + p.bonus + p.incentives)}</span></div>
              <div class="flex justify-between font-bold" style="border-top:1px solid #ccc; padding-top:6px;"><span>Gross Earnings:</span><span>${App.formatCurrency(p.gross)}</span></div>
            </div>
            <div>
              <h4 class="mb-2">Deductions</h4>
              <div class="flex justify-between mb-2"><span>PF Deduction:</span><span>${App.formatCurrency(p.pf)}</span></div>
              <div class="flex justify-between mb-2"><span>Professional Tax:</span><span>${App.formatCurrency(p.pt)}</span></div>
              <div class="flex justify-between mb-2"><span>TDS:</span><span>${App.formatCurrency(p.tds)}</span></div>
              <div class="flex justify-between font-bold" style="border-top:1px solid #ccc; padding-top:6px;"><span>Total Deductions:</span><span>${App.formatCurrency(p.deductions)}</span></div>
            </div>
          </div>
          <div class="mt-4" style="background: var(--primary-light); padding: 12px 16px; border-radius: 6px; display:flex; justify-content:space-between; font-size:16px; font-weight:700;">
            <span>Net Payable Salary:</span>
            <span style="color: var(--primary);">${App.formatCurrency(p.net)}</span>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="window.print()"><i class="fa-solid fa-print"></i> Print Payslip</button>
      `
    });
  }

  function remove(id) {
    if (!Permissions.guard('payroll', 'delete')) return;
    App.confirmDialog('Delete Payroll', 'Delete this payroll record?', () => {
      Storage.remove('payroll', id);
      App.toast('Payroll deleted', 'warning');
      render();
    });
  }

  return { render, onSearch, onFilter, onPage, openForm, save, markPaid, viewPayslip, remove };
})();
