const RecruitmentModule = (() => {
  let activeTab = 'jobs';

  function render() {
    const jobs = Storage.getAll('jobs');
    const candidates = Storage.getAll('candidates');
    const stages = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer Sent', 'Hired', 'Rejected'];

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Recruitment &amp; ATS</h2>
          <p>Manage job openings and track candidates through the hiring pipeline</p>
        </div>
        <div class="module-header-actions">
          <button class="btn btn-secondary" onclick="RecruitmentModule.openCandidateForm()">
            <i class="fa-solid fa-user-plus"></i> Add Candidate
          </button>
          <button class="btn btn-primary" onclick="RecruitmentModule.openJobForm()">
            <i class="fa-solid fa-plus"></i> Create Job Opening
          </button>
        </div>
      </div>

      <div class="tabs-nav">
        <button class="tab-btn ${activeTab === 'jobs' ? 'active' : ''}" onclick="RecruitmentModule.switchTab('jobs')">Job Openings (${jobs.length})</button>
        <button class="tab-btn ${activeTab === 'kanban' ? 'active' : ''}" onclick="RecruitmentModule.switchTab('kanban')">Candidate Pipeline (${candidates.length})</button>
      </div>

      ${activeTab === 'jobs' ? `
        <div class="card">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr><th>ID</th><th>Job Title</th><th>Department</th><th>Type</th><th>Location</th><th>Salary Range</th><th>Positions</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                ${jobs.map(j => `
                  <tr>
                    <td class="font-semibold">${j.id}</td>
                    <td class="font-semibold">${j.title}</td>
                    <td>${j.department}</td>
                    <td>${j.jobType}</td>
                    <td>${j.location}</td>
                    <td>${j.salaryRange}</td>
                    <td>${j.positions}</td>
                    <td><span class="badge ${j.status === 'Open' ? 'badge-success' : 'badge-gray'}">${j.status}</span></td>
                    <td>
                      <button class="btn-icon delete" onclick="RecruitmentModule.removeJob('${j.id}')"><i class="fa-regular fa-trash-can"></i></button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="kanban-board">
          ${stages.map(st => {
            const list = candidates.filter(c => c.stage === st);
            return `
              <div class="kanban-column">
                <div class="kanban-column-header">
                  <span>${st}</span>
                  <span class="badge badge-purple">${list.length}</span>
                </div>
                ${list.map(c => `
                  <div class="kanban-card">
                    <div class="font-semibold">${c.name}</div>
                    <div class="text-sm text-muted">${c.jobTitle}</div>
                    <div class="text-sm text-muted mt-2"><i class="fa-regular fa-calendar"></i> ${c.interviewDate}</div>
                    <div class="mt-2">
                      <select class="form-control" style="padding:4px 6px; font-size:12px;" onchange="RecruitmentModule.moveStage('${c.id}', this.value)">
                        ${stages.map(s => `<option ${c.stage === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                `).join('')}
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function switchTab(tab) { activeTab = tab; render(); }

  function moveStage(id, stage) {
    const c = Storage.update('candidates', id, { stage });
    if (stage === 'Hired') Storage.addLog('Candidate Hired', `${c.name} hired for ${c.jobTitle}`);
    App.toast(`Moved ${c.name} to ${stage}`);
    render();
  }

  function openJobForm() {
    const depts = Storage.getAll('departments');
    App.openModal({
      title: 'Create Job Opening',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Job Title</label><input type="text" id="jfTitle" class="form-control" required></div>
          <div class="form-group"><label class="form-label">Department</label><select id="jfDept" class="form-control">${depts.map(d => `<option>${d.name}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Location</label><input type="text" id="jfLoc" class="form-control" value="Remote"></div>
          <div class="form-group"><label class="form-label">Salary Range</label><input type="text" id="jfSal" class="form-control" value="$90k - $120k"></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="RecruitmentModule.saveJob()">Save Job</button>`
    });
  }

  function saveJob() {
    const title = document.getElementById('jfTitle').value.trim();
    if (!title) return App.toast('Job title required', 'error');
    Storage.create('jobs', {
      title, department: document.getElementById('jfDept').value, jobType: 'Full Time',
      location: document.getElementById('jfLoc').value, salaryRange: document.getElementById('jfSal').value,
      positions: 1, status: 'Open'
    }, 'JOB');
    App.toast('Job opening created');
    App.closeModal();
    render();
  }

  function openCandidateForm() {
    const jobs = Storage.getAll('jobs');
    App.openModal({
      title: 'Add Candidate',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Full Name</label><input type="text" id="cfName" class="form-control" required></div>
          <div class="form-group"><label class="form-label">Email</label><input type="email" id="cfEmail" class="form-control" required></div>
          <div class="form-group"><label class="form-label">Job Opening</label><select id="cfJob" class="form-control">${jobs.map(j => `<option value="${j.id}">${j.title}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Interview Date</label><input type="date" id="cfDate" class="form-control" value="${new Date().toISOString().split('T')[0]}"></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="RecruitmentModule.saveCandidate()">Save</button>`
    });
  }

  function saveCandidate() {
    const name = document.getElementById('cfName').value.trim();
    if (!name) return App.toast('Candidate name required', 'error');
    const job = Storage.getById('jobs', document.getElementById('cfJob').value);
    Storage.create('candidates', {
      name, email: document.getElementById('cfEmail').value, jobId: job?.id || '',
      jobTitle: job?.title || '', stage: 'Applied', interviewDate: document.getElementById('cfDate').value
    }, 'CAN');
    App.toast('Candidate added');
    App.closeModal();
    activeTab = 'kanban';
    render();
  }

  function removeJob(id) {
    App.confirmDialog('Delete Job', 'Delete this job opening?', () => {
      Storage.remove('jobs', id);
      App.toast('Job deleted', 'warning');
      render();
    });
  }

  return { render, switchTab, moveStage, openJobForm, saveJob, openCandidateForm, saveCandidate, removeJob };
})();
