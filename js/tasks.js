const TasksModule = (() => {
  function render() {
    if (!Permissions.guard('tasks', 'view')) return;
    const tasks = Permissions.filterRecords('tasks', Storage.getAll('tasks'), { empIdField: 'assigneeId' });
    const canCreate = Permissions.can('tasks', 'create');
    const canEdit = Permissions.can('tasks', 'edit');
    const canDelete = Permissions.can('tasks', 'delete');
    const statuses = ['To Do', 'In Progress', 'Review', 'Completed'];

    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Tasks &amp; Project Board</h2>
          <p>Kanban task board for employee assignments and deadlines</p>
        </div>
        <div class="module-header-actions">
          ${canCreate ? `<button class="btn btn-primary" onclick="TasksModule.openForm()">
            <i class="fa-solid fa-plus"></i> Create Task
          </button>` : ''}
        </div>
      </div>

      <div class="kanban-board">
        ${statuses.map(st => {
          const list = tasks.filter(t => t.status === st);
          return `
            <div class="kanban-column">
              <div class="kanban-column-header">
                <span>${st}</span>
                <span class="badge badge-purple">${list.length}</span>
              </div>
              ${list.map(t => `
                <div class="kanban-card">
                  <div class="flex justify-between items-center mb-2">
                    <span class="badge ${t.priority === 'Urgent' || t.priority === 'High' ? 'badge-danger' : 'badge-info'}">${t.priority}</span>
                    ${canDelete ? `<button class="btn-icon delete" style="width:24px;height:24px;" onclick="TasksModule.remove('${t.id}')"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                  </div>
                  <div class="font-semibold">${t.title}</div>
                  <div class="text-sm text-muted mt-2"><i class="fa-regular fa-user"></i> ${t.assigneeName}</div>
                  <div class="text-sm text-muted"><i class="fa-regular fa-calendar"></i> ${t.deadline}</div>
                  <div class="mt-2">
                    <select class="form-control" style="padding:4px 6px; font-size:12px;" onchange="TasksModule.moveStatus('${t.id}', this.value)">
                      ${statuses.map(s => `<option ${t.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }).join('')}
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function moveStatus(id, status) {
    const t = Storage.update('tasks', id, { status });
    if (status === 'Completed') Storage.addLog('Task Completed', `${t.title} completed`);
    App.toast(`Task moved to ${status}`);
    render();
  }

  function openForm() {
    const emps = Storage.getAll('employees');
    App.openModal({
      title: 'Create Task',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group full-width"><label class="form-label">Task Title</label><input type="text" id="tfTitle" class="form-control" required></div>
          <div class="form-group"><label class="form-label">Assign To</label><select id="tfEmp" class="form-control">${emps.map(e => `<option value="${e.id}">${e.fullName}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Priority</label><select id="tfPrio" class="form-control"><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></div>
          <div class="form-group"><label class="form-label">Deadline</label><input type="date" id="tfDate" class="form-control" value="${new Date().toISOString().split('T')[0]}"></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="TasksModule.save()">Create Task</button>`
    });
  }

  function save() {
    const title = document.getElementById('tfTitle').value.trim();
    if (!title) return App.toast('Title required', 'error');
    const emp = Storage.getById('employees', document.getElementById('tfEmp').value);
    Storage.create('tasks', {
      title, assigneeId: emp.id, assigneeName: emp.fullName,
      priority: document.getElementById('tfPrio').value,
      deadline: document.getElementById('tfDate').value,
      status: 'To Do'
    }, 'TSK');
    App.toast('Task created');
    App.closeModal();
    render();
  }

  function remove(id) {
    App.confirmDialog('Delete Task', 'Delete this task?', () => {
      Storage.remove('tasks', id);
      App.toast('Task deleted', 'warning');
      render();
    });
  }

  return { render, moveStatus, openForm, save, remove };
})();
