const AnnouncementsModule = (() => {
  function render() {
    if (!Permissions.guard('announcements', 'view')) return;
    const canCreate = Permissions.can('announcements', 'create');
    const canDelete = Permissions.can('announcements', 'delete');
    const anns = Storage.getAll('announcements');
    const events = Storage.getAll('events');
    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Announcements &amp; Company Events</h2>
          <p>Company-wide news, holidays, and upcoming milestones</p>
        </div>
        <div class="module-header-actions">
          ${canCreate ? `<button class="btn btn-primary" onclick="AnnouncementsModule.openForm()">
            <i class="fa-solid fa-bullhorn"></i> New Announcement
          </button>` : ''}
        </div>
      </div>

      <div class="charts-grid">
        <div class="card">
          <div class="card-header"><h3>Announcements (${anns.length})</h3></div>
          <div class="card-body">
            ${anns.map(a => `
              <div class="widget-list-item mb-3" style="flex-direction:column; align-items:flex-start;">
                <div class="flex justify-between w-full">
                  <span class="font-bold">${a.title}</span>
                  ${canDelete ? `<button class="btn-icon delete" onclick="AnnouncementsModule.remove('${a.id}')"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                </div>
                <p class="text-sm text-muted mt-2">${a.content}</p>
                <div class="text-sm text-muted mt-2">Posted by ${a.author} on ${a.date}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3>Upcoming Events &amp; Holidays</h3></div>
          <div class="card-body">
            ${events.map(ev => `
              <div class="widget-list-item mb-2">
                <div>
                  <div class="font-semibold">${ev.title}</div>
                  <div class="text-sm text-muted">${ev.type}</div>
                </div>
                <span class="badge badge-purple">${ev.date}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function openForm() {
    if (!Permissions.guard('announcements', 'create')) return;
    App.openModal({
      title: 'Publish Announcement',
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group full-width"><label class="form-label">Title</label><input type="text" id="anTitle" class="form-control" required></div>
          <div class="form-group full-width"><label class="form-label">Content</label><textarea id="anContent" class="form-control" required></textarea></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="AnnouncementsModule.save()">Publish</button>`
    });
  }

  function save() {
    const title = document.getElementById('anTitle').value.trim();
    const content = document.getElementById('anContent').value.trim();
    if (!title || !content) return App.toast('Title and content required', 'error');
    Storage.create('announcements', {
      title, content, author: Auth.getCurrentUser().name, date: new Date().toISOString().split('T')[0], published: true
    }, 'ANN');
    Storage.addNotification('New Announcement', title, 'info');
    App.toast('Announcement published');
    App.closeModal();
    render();
  }

  function remove(id) {
    if (!Permissions.guard('announcements', 'delete')) return;
    Storage.remove('announcements', id);
    App.toast('Announcement removed', 'warning');
    render();
  }

  return { render, openForm, save, remove };
})();
