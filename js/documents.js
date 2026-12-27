const DocumentsModule = (() => {
  let search = '';

  function render() {
    if (!Permissions.guard('documents', 'view')) return;
    const canCreate = Permissions.can('documents', 'create');
    const canDelete = Permissions.can('documents', 'delete');
    let scoped = Permissions.filterRecords('documents', Storage.getAll('documents'));
    if (search) {
      const q = search.toLowerCase();
      scoped = scoped.filter(d => ['title', 'category', 'empName', 'fileName'].some(f => String(d[f] || '').toLowerCase().includes(q)));
    }
    const res = { items: scoped };

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Document Management</h2>
          <p>Local demo storage for employee &amp; company documents</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-primary" onclick="DocumentsModule.openForm()">
            <i class="fa-solid fa-upload"></i> Upload Document
          </button>
        </div>
      </div>

      <div class="card">
        <div class="filters-bar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" placeholder="Search documents..." value="${search}" oninput="DocumentsModule.onSearch(this.value)">
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>ID</th><th>Title</th><th>Category</th><th>Employee</th><th>File Name</th><th>Upload Date</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${res.items.map(d => `
                <tr>
                  <td class="font-semibold">${d.id}</td>
                  <td class="font-semibold">${d.title}</td>
                  <td><span class="badge badge-info">${d.category}</span></td>
                  <td>${d.empName}</td>
                  <td class="text-sm text-muted">${d.fileName}</td>
                  <td>${d.uploadDate}</td>
                  <td>
                    ${canDelete ? `<button class="btn-icon delete" onclick="DocumentsModule.remove('${d.id}')"><i class="fa-regular fa-trash-can"></i></button>` : ''}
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

  function onSearch(v) { search = v; render(); }

  function openForm() {
    const emps = Storage.getAll('employees');
    const cats = ['Aadhaar', 'PAN', 'Resume', 'Offer Letter', 'Joining Letter', 'Employment Contract', 'Experience Letter', 'Relieving Letter', 'Payslip', 'Certificates'];
    App.openModal({
      title: 'Upload Document (Local Demo)',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Document Title</label><input type="text" id="docTitle" class="form-control" required></div>
          <div class="form-group"><label class="form-label">Category</label><select id="docCat" class="form-control">${cats.map(c => `<option>${c}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Employee</label><select id="docEmp" class="form-control">${emps.map(e => `<option value="${e.id}">${e.fullName}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Select File</label><input type="file" id="docFile" class="form-control"></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="DocumentsModule.save()">Upload</button>`
    });
  }

  function save() {
    const title = document.getElementById('docTitle').value.trim();
    if (!title) return App.toast('Title required', 'error');
    const emp = Storage.getById('employees', document.getElementById('docEmp').value);
    const fileInput = document.getElementById('docFile');
    const fileName = fileInput.files[0] ? fileInput.files[0].name : 'demo_document.pdf';

    Storage.create('documents', {
      title, category: document.getElementById('docCat').value,
      empId: emp.id, empName: emp.fullName,
      uploadDate: new Date().toISOString().split('T')[0],
      fileName
    }, 'DOC');
    App.toast('Document uploaded to local demo storage');
    App.closeModal();
    render();
  }

  function remove(id) {
    if (!Permissions.guard('documents', 'delete')) return;
    App.confirmDialog('Delete Document', 'Delete this document?', () => {
      Storage.remove('documents', id);
      App.toast('Document deleted', 'warning');
      render();
    });
  }

  return { render, onSearch, openForm, save, remove };
})();
