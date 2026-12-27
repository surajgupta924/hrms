const ExpensesModule = (() => {
  function render() {
    const expenses = Storage.getAll('expenses');
    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Expense Management</h2>
          <p>Submit, approve, and track employee expense reimbursements</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-primary" onclick="ExpensesModule.openForm()">
            <i class="fa-solid fa-plus"></i> Submit Expense
          </button>
        </div>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>ID</th><th>Employee</th><th>Category</th><th>Date</th><th>Amount</th><th>Description</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${expenses.map(ex => `
                <tr>
                  <td class="font-semibold">${ex.id}</td>
                  <td class="font-semibold">${ex.empName}</td>
                  <td>${ex.category}</td>
                  <td>${ex.date}</td>
                  <td class="font-bold">${App.formatCurrency(ex.amount)}</td>
                  <td class="text-sm">${ex.description}</td>
                  <td><span class="badge ${ex.status === 'Reimbursed' || ex.status === 'Approved' ? 'badge-success' : ex.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}">${ex.status}</span></td>
                  <td>
                    <div class="flex gap-2">
                      ${ex.status === 'Pending' ? `<button class="btn btn-sm btn-success" onclick="ExpensesModule.setStatus('${ex.id}', 'Approved')">Approve</button>` : ''}
                      ${ex.status === 'Approved' ? `<button class="btn btn-sm btn-primary" onclick="ExpensesModule.setStatus('${ex.id}', 'Reimbursed')">Reimburse</button>` : ''}
                      <button class="btn-icon delete" onclick="ExpensesModule.remove('${ex.id}')"><i class="fa-regular fa-trash-can"></i></button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function openForm() {
    const emps = Storage.getAll('employees');
    App.openModal({
      title: 'Submit Expense',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Employee</label><select id="exEmp" class="form-control">${emps.map(e => `<option value="${e.id}">${e.fullName}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Category</label><select id="exCat" class="form-control"><option>Travel</option><option>Food</option><option>Accommodation</option><option>Internet</option><option>Office Supplies</option><option>Transport</option><option>Other</option></select></div>
          <div class="form-group"><label class="form-label">Amount ($)</label><input type="number" id="exAmt" class="form-control" value="100"></div>
          <div class="form-group"><label class="form-label">Date</label><input type="date" id="exDate" class="form-control" value="${new Date().toISOString().split('T')[0]}"></div>
          <div class="form-group full-width"><label class="form-label">Description</label><textarea id="exDesc" class="form-control"></textarea></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="ExpensesModule.save()">Submit</button>`
    });
  }

  function save() {
    const emp = Storage.getById('employees', document.getElementById('exEmp').value);
    Storage.create('expenses', {
      empId: emp.id, empName: emp.fullName,
      category: document.getElementById('exCat').value,
      amount: Number(document.getElementById('exAmt').value) || 0,
      date: document.getElementById('exDate').value,
      description: document.getElementById('exDesc').value || 'Business expense',
      status: 'Pending'
    }, 'EXP');
    App.toast('Expense submitted');
    App.closeModal();
    render();
  }

  function setStatus(id, status) {
    Storage.update('expenses', id, { status });
    App.toast(`Expense marked as ${status}`);
    render();
  }

  function remove(id) {
    App.confirmDialog('Delete Expense', 'Delete this expense record?', () => {
      Storage.remove('expenses', id);
      App.toast('Expense deleted', 'warning');
      render();
    });
  }

  return { render, openForm, save, setStatus, remove };
})();
