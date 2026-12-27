const DesignationsModule = (() => {
  function render() {
    const desigs = Storage.getAll('designations');
    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Designations &amp; Organization Chart</h2>
          <p>Define job levels, grades, and reporting hierarchy</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-primary" onclick="DesignationsModule.openForm()">
            <i class="fa-solid fa-plus"></i> Add Designation
          </button>
        </div>
      </div>

      <div class="card mb-4">
        <div class="card-header"><h3>Organizational Hierarchy Chart</h3></div>
        <div class="org-tree">
          <div class="org-level">
            <div class="org-node">
              <div class="font-bold">Alexander Vance</div>
              <div class="text-sm text-muted">Chief Executive Officer (L10)</div>
            </div>
          </div>
          <div class="org-level">
            <div class="org-node">
              <div class="font-bold">Sophia Chen</div>
              <div class="text-sm text-muted">HR Manager (L7)</div>
            </div>
            <div class="org-node">
              <div class="font-bold">Marcus Sterling</div>
              <div class="text-sm text-muted">Engineering Manager (L7)</div>
            </div>
            <div class="org-node">
              <div class="font-bold">David Kim</div>
              <div class="text-sm text-muted">Payroll Administrator (L5)</div>
            </div>
          </div>
          <div class="org-level">
            <div class="org-node">
              <div class="font-bold">Elena Rostova</div>
              <div class="text-sm text-muted">Software Engineer (L4)</div>
            </div>
            <div class="org-node">
              <div class="font-bold">Ava Martinez</div>
              <div class="text-sm text-muted">Support Lead (L5)</div>
            </div>
            <div class="org-node">
              <div class="font-bold">Olivia Bennett</div>
              <div class="text-sm text-muted">Marketing Specialist (L4)</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>All Designations (${desigs.length})</h3></div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Department</th>
                <th>Level</th>
                <th>Grade</th>
                <th>Reports To</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${desigs.map(d => `
                <tr>
                  <td class="font-semibold">${d.id}</td>
                  <td class="font-semibold">${d.title}</td>
                  <td>${d.department}</td>
                  <td><span class="badge badge-info">${d.level}</span></td>
                  <td><span class="badge badge-purple">${d.grade}</span></td>
                  <td>${d.reportsTo}</td>
                  <td>
                    <div class="flex gap-2">
                      <button class="btn-icon" onclick="DesignationsModule.openForm('${d.id}')"><i class="fa-regular fa-pen-to-square"></i></button>
                      <button class="btn-icon delete" onclick="DesignationsModule.remove('${d.id}')"><i class="fa-regular fa-trash-can"></i></button>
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

  function openForm(id = null) {
    const d = id ? Storage.getById('designations', id) : null;
    const depts = Storage.getAll('departments');
    App.openModal({
      title: d ? 'Edit Designation' : 'Add Designation',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Title <span class="required">*</span></label>
            <input type="text" id="dsTitle" class="form-control" value="${d ? d.title : ''}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Department</label>
            <select id="dsDept" class="form-control">
              ${depts.map(dp => `<option ${d && d.department === dp.name ? 'selected' : ''}>${dp.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Job Level</label>
            <input type="text" id="dsLevel" class="form-control" value="${d ? d.level : 'L4'}">
          </div>
          <div class="form-group">
            <label class="form-label">Grade</label>
            <input type="text" id="dsGrade" class="form-control" value="${d ? d.grade : 'IC2'}">
          </div>
          <div class="form-group full-width">
            <label class="form-label">Reports To</label>
            <input type="text" id="dsReports" class="form-control" value="${d ? d.reportsTo : 'Engineering Manager'}">
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="DesignationsModule.save('${id || ''}')">Save</button>
      `
    });
  }

  function save(id) {
    const title = document.getElementById('dsTitle').value.trim();
    if (!title) return App.toast('Title is required', 'error');
    const payload = {
      title,
      department: document.getElementById('dsDept').value,
      level: document.getElementById('dsLevel').value.trim(),
      grade: document.getElementById('dsGrade').value.trim(),
      reportsTo: document.getElementById('dsReports').value.trim()
    };
    if (id) {
      Storage.update('designations', id, payload);
      App.toast('Designation updated');
    } else {
      Storage.create('designations', payload, 'DES');
      App.toast('Designation added');
    }
    App.closeModal();
    render();
  }

  function remove(id) {
    App.confirmDialog('Delete Designation', 'Delete this designation?', () => {
      Storage.remove('designations', id);
      App.toast('Designation deleted', 'warning');
      render();
    });
  }

  return { render, openForm, save, remove };
})();
