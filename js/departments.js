const DepartmentsModule = (() => {
  function render() {
    const depts = Storage.getAll('departments');
    const emps = Storage.getAll('employees');

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Departments</h2>
          <p>Manage organizational departments, heads, and budgets</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-primary" onclick="DepartmentsModule.openForm()">
            <i class="fa-solid fa-plus"></i> Add Department
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        ${depts.map(d => {
          const count = emps.filter(e => e.department === d.name).length;
          return `
            <div class="card" style="padding: 20px;">
              <div class="flex justify-between items-center mb-2">
                <span class="badge badge-purple">${d.id}</span>
                <div class="flex gap-2">
                  <button class="btn-icon" onclick="DepartmentsModule.openForm('${d.id}')"><i class="fa-regular fa-pen-to-square"></i></button>
                  <button class="btn-icon delete" onclick="DepartmentsModule.remove('${d.id}')"><i class="fa-regular fa-trash-can"></i></button>
                </div>
              </div>
              <h3 style="font-size:17px; font-weight:700; margin-bottom:4px;">${d.name}</h3>
              <p class="text-sm text-muted mb-4">${d.description || ''}</p>
              <div class="text-sm" style="display:flex; flex-direction:column; gap:6px; border-top:1px solid var(--border-color); padding-top:12px;">
                <div><strong>Head:</strong> ${d.head}</div>
                <div><strong>Employees:</strong> <span class="badge badge-info">${count}</span></div>
                <div><strong>Location:</strong> ${d.location}</div>
                <div><strong>Budget:</strong> ${App.formatCurrency(d.budget)}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function openForm(id = null) {
    const d = id ? Storage.getById('departments', id) : null;
    App.openModal({
      title: d ? `Edit Department (${d.name})` : 'Add Department',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Department Name <span class="required">*</span></label>
            <input type="text" id="dfName" class="form-control" value="${d ? d.name : ''}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Department Head</label>
            <input type="text" id="dfHead" class="form-control" value="${d ? d.head : ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Location</label>
            <input type="text" id="dfLoc" class="form-control" value="${d ? d.location : 'HQ'}">
          </div>
          <div class="form-group">
            <label class="form-label">Annual Budget ($)</label>
            <input type="number" id="dfBudget" class="form-control" value="${d ? d.budget : 250000}">
          </div>
          <div class="form-group full-width">
            <label class="form-label">Description</label>
            <textarea id="dfDesc" class="form-control">${d ? d.description : ''}</textarea>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="DepartmentsModule.save('${id || ''}')">Save Department</button>
      `
    });
  }

  function save(id) {
    const name = document.getElementById('dfName').value.trim();
    if (!name) return App.toast('Department name is required', 'error');
    const payload = {
      name,
      head: document.getElementById('dfHead').value.trim(),
      location: document.getElementById('dfLoc').value.trim(),
      budget: Number(document.getElementById('dfBudget').value) || 0,
      description: document.getElementById('dfDesc').value.trim()
    };
    if (id) {
      Storage.update('departments', id, payload);
      App.toast('Department updated');
    } else {
      Storage.create('departments', payload, 'DEP');
      App.toast('Department created');
    }
    App.closeModal();
    render();
  }

  function remove(id) {
    App.confirmDialog('Delete Department', 'Are you sure you want to delete this department?', () => {
      Storage.remove('departments', id);
      App.toast('Department deleted', 'warning');
      render();
    });
  }

  return { render, openForm, save, remove };
})();
