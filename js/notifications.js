const NotificationsModule = (() => {
  function refreshBadge() {
    const notifs = Storage.getAll('notifications');
    const unread = notifs.some(n => !n.read);
    const dot = document.getElementById('notifDot');
    if (dot) dot.classList.toggle('hidden', !unread);
  }

  function renderDropdown() {
    const notifs = Storage.getAll('notifications');
    const drop = document.getElementById('notifDropdown');
    if (!drop) return;

    drop.innerHTML = `
      <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
        <span class="font-bold">Notifications</span>
        <button class="btn btn-sm btn-secondary" onclick="NotificationsModule.markAllRead()">Mark all read</button>
      </div>
      <div style="max-height: 300px; overflow-y: auto;">
        ${notifs.length ? notifs.slice(0, 8).map(n => `
          <div class="dropdown-item" style="flex-direction:column; align-items:flex-start; gap:2px; ${n.read ? 'opacity:0.7;' : 'background:#f8fafc;'}">
            <div class="font-semibold">${n.title}</div>
            <div class="text-sm text-muted">${n.message}</div>
          </div>
        `).join('') : '<div style="padding:20px; text-align:center;" class="text-muted">No notifications</div>'}
      </div>
    `;
  }

  function markAllRead() {
    const notifs = Storage.getAll('notifications').map(n => ({ ...n, read: true }));
    Storage.set(Storage.KEYS.notifications, notifs);
    refreshBadge();
    renderDropdown();
  }

  return { refreshBadge, renderDropdown, markAllRead };
})();
