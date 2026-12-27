const AssetsModule = (() => {
  function render() {
    const assets = Storage.getAll('assets');
    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Company Assets Management</h2>
          <p>Track laptops, monitors, mobile devices, and employee assignments</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-primary" onclick="AssetsModule.openForm()">
            <i class="fa-solid fa-plus"></i> Add Asset
          </button>
        </div>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>ID</th><th>Asset Name</th><th>Category</th><th>Serial #</th><th>Assigned To</th><th>Condition</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${assets.map(a => `
                <tr>
                  <td class="font-semibold">${a.id}</td>
                  <td class="font-semibold">${a.name}</td>
                  <td>${a.category}</td>
                  <td class="text-sm text-muted">${a.serialNumber}</td>
                  <td>${a.assignedTo}</td>
                  <td>${a.condition}</td>
                  <td><span class="badge ${a.status === 'Assigned' ? 'badge-info' : 'badge-success'}">${a.status}</span></td>
                  <td>
                    <div class="flex gap-2">
                      ${a.status === 'Assigned' ? `<button class="btn btn-sm btn-secondary" onclick="AssetsModule.returnAsset('${a.id}')">Return</button>` : ''}
                      <button class="btn-icon delete" onclick="AssetsModule.remove('${a.id}')"><i class="fa-regular fa-trash-can"></i></button>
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
      title: 'Add Company Asset',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Asset Name</label><input type="text" id="asName" class="form-control" required></div>
          <div class="form-group"><label class="form-label">Category</label><select id="asCat" class="form-control"><option>Laptop</option><option>Desktop</option><option>Monitor</option><option>Mobile Phone</option><option>ID Card</option><option>Office Equipment</option></select></div>
          <div class="form-group"><label class="form-label">Serial Number</label><input type="text" id="asSerial" class="form-control" value="SN-NX-${Math.floor(10000 + Math.random() * 90000)}"></div>
          <div class="form-group"><label class="form-label">Assign To</label><select id="asEmp" class="form-control"><option value="">Unassigned</option>${emps.map(e => `<option value="${e.fullName}">${e.fullName}</option>`).join('')}</select></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="AssetsModule.save()">Save Asset</button>`
    });
  }

  function save() {
    const name = document.getElementById('asName').value.trim();
    if (!name) return App.toast('Asset name required', 'error');
    const assigned = document.getElementById('asEmp').value;
    Storage.create('assets', {
      name, category: document.getElementById('asCat').value,
      serialNumber: document.getElementById('asSerial').value,
      purchaseDate: new Date().toISOString().split('T')[0],
      assignedTo: assigned || 'Unassigned',
      status: assigned ? 'Assigned' : 'Available',
      condition: 'Good'
    }, 'AST');
    App.toast('Asset added');
    App.closeModal();
    render();
  }

  function returnAsset(id) {
    Storage.update('assets', id, { assignedTo: 'Unassigned', status: 'Available' });
    App.toast('Asset marked as returned');
    render();
  }

  function remove(id) {
    App.confirmDialog('Delete Asset', 'Delete this asset?', () => {
      Storage.remove('assets', id);
      App.toast('Asset deleted', 'warning');
      render();
    });
  }

  return { render, openForm, save, returnAsset, remove };
})();
