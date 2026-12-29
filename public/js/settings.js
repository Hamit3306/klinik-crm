'use strict';

window.Settings = {
  async render(force = false) {
    if (force) {
      try {
        const data = await App.api('/api/user/preferences');
        if (data?.preferences) {
          App.preferences = App.normalizePreferences(data.preferences);
          if (App.user) App.user.preferences = App.preferences;
          App.applyPreferences();
        }
      } catch (error) {
        App.notify(error.message || 'Ayarlar yüklenemedi.', 'error');
      }
    }

    const accessible = App.getAccessibleNavItems();
    const hiddenSet = new Set(App.preferences?.hiddenNavItems || []);
    const visibleCount = accessible.filter(item => !hiddenSet.has(item.key)).length;

    const renderNavRow = item => {
      const isVisible = !hiddenSet.has(item.key);
      return `
        <div class="settings-nav-row ${isVisible ? '' : 'is-hidden'}" data-nav-key="${App.attr(item.key)}">
          <div class="settings-item-main">
            <div class="settings-item-icon"><i class="${App.attr(item.icon)}"></i></div>
            <div class="settings-item-info">
              <div class="settings-item-title-row">
                <span class="settings-item-title">${App.escape(item.label)}</span>
                ${item.adminOnly ? '<span class="settings-role-tag">Yönetici</span>' : ''}
              </div>
              <p class="settings-item-desc">${App.escape(item.desc)}</p>
            </div>
          </div>
          <div class="settings-item-controls">
            <span class="settings-status-pill ${isVisible ? 'is-visible' : 'is-hidden'}">
              ${isVisible ? 'Görünür' : 'Gizli'}
            </span>
            <label class="toggle-switch" title="${isVisible ? 'Menüden gizle' : 'Menüde göster'}">
              <input type="checkbox" ${isVisible ? 'checked' : ''} onchange="Settings.toggleNavItem('${App.attr(item.key)}', this)">
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>
      `;
    };

    document.getElementById('page-content').innerHTML = `
      <div class="settings-page animate-fade-in">
        <div class="settings-hero">
          <div class="settings-hero-info">
            <div class="settings-hero-icon"><i class="ri-settings-3-line"></i></div>
            <div>
              <div class="settings-hero-title-row">
                <h2>Sol Menü Ayarları</h2>
                <span id="settings-visible-summary" class="settings-count-pill">
                  ${visibleCount} / ${accessible.length} Görünür
                </span>
                <span id="settings-save-status" class="settings-save-pill">
                  <i class="ri-checkbox-circle-line"></i> Otomatik Kayıt
                </span>
              </div>
              <p class="settings-hero-subtitle">Sol menüde görünen sekmeleri buradan açıp kapatabilirsiniz. Kapatılan modüller arka planda çalışmaya devam eder.</p>
            </div>
          </div>
          <div class="settings-hero-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="Settings.showAll()">
              <i class="ri-eye-line"></i> Tümünü Göster
            </button>
          </div>
        </div>

        <div class="settings-card">
          <div class="settings-nav-list">
            ${accessible.map(renderNavRow).join('')}
          </div>

          <div class="settings-info-note">
            <i class="ri-information-line"></i>
            <span>Buradan kapattığınız sekmeler yalnızca sol menüden gizlenir; Meta webhookları, WhatsApp/Instagram mesajları, lead kayıtları ve diğer tüm arka plan işlemleri kesintisiz çalışmaya devam eder.</span>
          </div>
        </div>
      </div>
    `;
  },

  setSaveStatus(state, text) {
    const badge = document.getElementById('settings-save-status');
    if (!badge) return;
    badge.className = `settings-save-pill ${state ? `is-${state}` : ''}`.trim();
    const icons = {
      saving: 'ri-loader-4-line',
      saved: 'ri-checkbox-circle-line',
      error: 'ri-error-warning-line'
    };
    badge.innerHTML = `<i class="${icons[state] || 'ri-checkbox-circle-line'}"></i> ${App.escape(text)}`;
  },

  updateCountersInPlace() {
    const accessible = App.getAccessibleNavItems();
    const hiddenSet = new Set(App.preferences?.hiddenNavItems || []);
    const visibleCount = accessible.filter(item => !hiddenSet.has(item.key)).length;

    const summaryEl = document.getElementById('settings-visible-summary');
    if (summaryEl) summaryEl.textContent = `${visibleCount} / ${accessible.length} Görünür`;
  },

  async toggleNavItem(key, checkbox) {
    const accessible = App.getAccessibleNavItems().map(item => item.key);
    const currentHidden = new Set(App.preferences?.hiddenNavItems || []);

    if (checkbox.checked) {
      currentHidden.delete(key);
    } else {
      currentHidden.add(key);
      const remaining = accessible.filter(itemKey => !currentHidden.has(itemKey));
      if (remaining.length === 0) {
        checkbox.checked = true;
        App.notify('En az bir menü öğesi görünür kalmalıdır.', 'warning');
        return;
      }
    }

    const row = document.querySelector(`.settings-nav-row[data-nav-key="${key}"]`);
    const pill = row?.querySelector('.settings-status-pill');
    if (row) row.classList.toggle('is-hidden', !checkbox.checked);
    if (pill) {
      pill.classList.toggle('is-visible', checkbox.checked);
      pill.classList.toggle('is-hidden', !checkbox.checked);
      pill.textContent = checkbox.checked ? 'Görünür' : 'Gizli';
    }

    this.setSaveStatus('saving', 'Kaydediliyor...');
    try {
      await App.savePreferences({
        ...App.preferences,
        hiddenNavItems: Array.from(currentHidden)
      });
      this.updateCountersInPlace();
      this.setSaveStatus('saved', 'Kaydedildi');
    } catch {
      checkbox.checked = !checkbox.checked;
      if (row) row.classList.toggle('is-hidden', !checkbox.checked);
      if (pill) {
        pill.classList.toggle('is-visible', checkbox.checked);
        pill.classList.toggle('is-hidden', !checkbox.checked);
        pill.textContent = checkbox.checked ? 'Görünür' : 'Gizli';
      }
      this.updateCountersInPlace();
      this.setSaveStatus('error', 'Kaydedilemedi');
    }
  },

  async showAll() {
    this.setSaveStatus('saving', 'Kaydediliyor...');
    try {
      await App.savePreferences({
        ...App.preferences,
        hiddenNavItems: []
      });
      this.render();
      this.setSaveStatus('saved', 'Kaydedildi');
      App.notify('Tüm menü seçenekleri görünür yapıldı.', 'success');
    } catch {
      this.setSaveStatus('error', 'Kaydedilemedi');
    }
  }
};
