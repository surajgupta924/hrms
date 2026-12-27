const PerformanceModule = (() => {
  function render() {
    const reviews = Storage.getAll('performance');
    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Performance Management</h2>
          <p>Appraisal cycles, KPI scorecards, and promotion recommendations</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-primary" onclick="PerformanceModule.openForm()">
            <i class="fa-solid fa-plus"></i> Add Review
          </button>
        </div>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Employee</th>
                <th>Cycle</th>
                <th>Reviewer</th>
                <th>Overall Score</th>
                <th>Promotion</th>
                <th>Feedback</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${reviews.map(r => `
                <tr>
                  <td class="font-semibold">${r.id}</td>
                  <td><div class="font-semibold">${r.empName}</div><div class="text-sm text-muted">${r.department}</div></td>
                  <td>${r.cycle}</td>
                  <td>${r.reviewer}</td>
                  <td><span class="badge badge-purple">${r.overallScore} / 5.0</span></td>
                  <td><span class="badge ${r.promotionRec === 'Yes' ? 'badge-success' : 'badge-gray'}">${r.promotionRec}</span></td>
                  <td class="text-sm">${r.feedback}</td>
                  <td>
                    <button class="btn-icon delete" onclick="PerformanceModule.remove('${r.id}')"><i class="fa-regular fa-trash-can"></i></button>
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
      title: 'Assign Performance Review',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Employee</label>
            <select id="prEmp" class="form-control">
              ${emps.map(e => `<option value="${e.id}">${e.fullName}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Appraisal Cycle</label>
            <input type="text" id="prCycle" class="form-control" value="Q4 2026 Appraisal">
          </div>
          <div class="form-group">
            <label class="form-label">Overall Score (1-5)</label>
            <input type="number" step="0.1" min="1" max="5" id="prScore" class="form-control" value="4.5">
          </div>
          <div class="form-group">
            <label class="form-label">Promotion Recommended</label>
            <select id="prPromo" class="form-control"><option>No</option><option>Yes</option></select>
          </div>
          <div class="form-group full-width">
            <label class="form-label">Manager Feedback</label>
            <textarea id="prFeedback" class="form-control"></textarea>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="PerformanceModule.save()">Save Review</button>
      `
    });
  }

  function save() {
    const empId = document.getElementById('prEmp').value;
    const emp = Storage.getById('employees', empId);
    Storage.create('performance', {
      empId, empName: emp.fullName, department: emp.department,
      cycle: document.getElementById('prCycle').value,
      reviewer: Auth.getCurrentUser().name,
      overallScore: document.getElementById('prScore').value,
      promotionRec: document.getElementById('prPromo').value,
      feedback: document.getElementById('prFeedback').value || 'Solid performance.'
    }, 'PRF');
    App.toast('Performance review added');
    App.closeModal();
    render();
  }

  function remove(id) {
    App.confirmDialog('Delete Review', 'Delete this performance review?', () => {
      Storage.remove('performance', id);
      App.toast('Review deleted', 'warning');
      render();
    });
  }

  return { render, openForm, save, remove };
})();
