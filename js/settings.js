const SettingsModule = (() => {
  function render() {
    const s = Storage.get(Storage.KEYS.settings, {});
    const html = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>System Settings</h2>
          <p>Company profile, attendance rules, leave policies, and LocalStorage backup</p>
        </div>
      </div>

      <div class="charts-grid">
        <div class="card">
          <div class="card-header"><h3>Company Profile &amp; Policies</h3></div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-group"><label class="form-label">Company Name</label><input type="text" id="stName" class="form-control" value="${s.companyName || ''}"></div>
              <div class="form-group"><label class="form-label">Contact Email</label><input type="email" id="stEmail" class="form-control" value="${s.contactEmail || ''}"></div>
              <div class="form-group"><label class="form-label">Working Days</label><input type="text" id="stDays" class="form-control" value="${s.workingDays || 'Mon - Fri'}"></div>
              <div class="form-group"><label class="form-label">Office Timings</label><input type="text" id="stTime" class="form-control" value="${s.officeTimings || '09:00 AM - 06:00 PM'}"></div>
              <div class="form-group full-width"><label class="form-label">Company Address</label><input type="text" id="stAddr" class="form-control" value="${s.companyAddress || ''}"></div>
            </div>
            <button class="btn btn-primary mt-4" onclick="SettingsModule.saveSettings()">Save Settings</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3>Data Backup &amp; Demo Controls</h3></div>
          <div class="card-body" style="display:flex; flex-direction:column; gap:14px;">
            <p class="text-muted">Export all HRMS data as JSON, import a backup, or reset to the original 50-employee demo dataset.</p>
            <button class="btn btn-secondary" onclick="SettingsModule.exportJSON()"><i class="fa-solid fa-download"></i> Export All Data (JSON)</button>
            <div>
              <label class="form-label">Import JSON Backup</label>
              <input type="file" id="importJsonFile" accept=".json" class="form-control mt-2" onchange="SettingsModule.importJSON(this)">
            </div>
            <button class="btn btn-danger" onclick="SettingsModule.resetDemo()"><i class="fa-solid fa-rotate-left"></i> Reset Demo Data</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('mainContent').innerHTML = html;
  }

  function saveSettings() {
    const s = Storage.get(Storage.KEYS.settings, {});
    Storage.set(Storage.KEYS.settings, {
      ...s,
      companyName: document.getElementById('stName').value,
      contactEmail: document.getElementById('stEmail').value,
      workingDays: document.getElementById('stDays').value,
      officeTimings: document.getElementById('stTime').value,
      companyAddress: document.getElementById('stAddr').value
    });
    App.toast('Settings saved successfully');
  }

  function exportJSON() {
    const blob = new Blob([Storage.exportAllJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexushr_backup.json';
    a.click();
    URL.revokeObjectURL(url);
    App.toast('JSON backup exported');
  }

  function importJSON(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        Storage.importAllJSON(e.target.result);
        App.toast('Backup imported successfully');
        App.navigate('dashboard');
      } catch {
        App.toast('Invalid JSON file', 'error');
      }
    };
    reader.readAsText(file);
  }

  function resetDemo() {
    App.confirmDialog('Reset Demo Data', 'This will restore all 50 employees and default demo records. Continue?', () => {
      Storage.resetDemoData();
      App.toast('Demo data reset successfully');
      App.navigate('dashboard');
    });
  }

  return { render, saveSettings, exportJSON, importJSON, resetDemo };
})();
