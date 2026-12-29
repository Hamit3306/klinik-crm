'use strict';

window.Ads = {
  items: [],
  view: 'list', // 'list' | 'people' | 'manager'
  managerTab: 'maliyet', // 'maliyet' | 'takvim'
  selectedAdId: null,
  selectedAd: null,
  people: [],
  personFilter: 'all',
  personProcedureFilter: 'all',
  overdueCount: 0,
  alerts: [],
  alertCount: 0,
  alertFilter: 'all',
  _startupPopupShown: false,
  costStartDate: '',
  costEndDate: '',
  costRangePreset: 'all',
  expandedCostIds: [],
  costChartInstance: null,
  costChartTarget: null,
  costChartRange: 'all',
  _activeChartPeople: [],
  calendarYear: new Date().getFullYear(),
  calendarMonth: new Date().getMonth(),
  calendarViewOpen: true,
  calendarItems: [],
  calendarToday: '',

  adTypes: [
    { key: 'Form', label: 'Form', fullLabel: 'Instagram Lead Form Reklamı', cls: 'is-form', icon: 'ri-survey-line' },
    { key: 'Wp', label: 'Wp', fullLabel: 'Instagram WhatsApp Mesaj Reklamı', cls: 'is-wp', icon: 'ri-whatsapp-line' },
    { key: 'Reklam Dışı', label: 'Reklam Dışı', fullLabel: 'Organik / Referans / DM Kaynağı', cls: 'is-organic', icon: 'ri-user-heart-line' }
  ],

  personStatuses: ['Randevu', 'İşlem Yapıldı', 'İptal'],

  procedureGroups: [
    {
      label: 'Botoks İşlemleri',
      items: [
        'Botoks',
        'Diş Sıkma Botoksu',
        'Migren Botoksu',
        'Koltuk Altı Botoksu'
      ]
    },
    {
      label: 'Dolgu & Şekillendirme',
      items: [
        'Dolgu',
        'Dudak Dolgusu',
        'Göz Altı Dolgusu',
        'Orta Yüz Dolgusu',
        'Nazolabial Dolgu',
        'Elmacık Dolgusu',
        'Çene Dolgusu',
        'Burun Dolgusu',
        'Jawline Dolgusu',
        'Dolgu Eritme'
      ]
    },
    {
      label: 'Mezoterapi & Cilt Gençleştirme',
      items: [
        'Gençlik Aşısı',
        'Yüz Mezoterapisi',
        'Göz Altı Mezoterapisi',
        'Saç Mezoterapisi',
        'Eksozom',
        'Jalupro',
        'Radiesse',
        'HArmoniCa',
        'Sculptra',
        'Sıvı Yüz Germe'
      ]
    },
    {
      label: 'Ameliyat & Operasyonlar',
      items: [
        'Rinoplasti (Burun Estetiği)',
        'Revizyon Rinoplasti',
        'Kepçe Kulak Ameliyatı',
        'Nefes Alma Operasyonu',
        'Göz Kapağı Operasyonu'
      ]
    },
    {
      label: 'Muayene & Serum / Kokteyl',
      items: [
        'Muayene',
        'Koku ve Tat Muayenesi',
        'İnfinity Kokteyl',
        'Myers Kokteyl',
        'Damardan Enerji Serumu / Kronik Yorgunluk Tedavisi'
      ]
    }
  ],

  getAllProcedures() {
    return this.procedureGroups.reduce((acc, g) => acc.concat(g.items), []);
  },

  renderProcedureOptgroups(selectedValue = '', countsMap = null) {
    return this.procedureGroups.map(group => `
      <optgroup label="${App.attr(group.label)}">
        ${group.items.map(name => {
          const cnt = countsMap ? (countsMap[name] || 0) : 0;
          const labelText = countsMap && cnt > 0 ? `${name} (${cnt})` : name;
          return `<option value="${App.attr(name)}" ${selectedValue === name ? 'selected' : ''}>${App.escape(labelText)}</option>`;
        }).join('')}
      </optgroup>
    `).join('');
  },

  monthNames: [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ],

  shortMonthNames: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],

  isValidIsoDate(val) {
    return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
  },

  addIsoDays(iso, delta) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + delta));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  },

  formatChartDayShort(iso) {
    if (!this.isValidIsoDate(iso)) return iso || '-';
    const [, m, d] = iso.split('-').map(Number);
    return `${d} ${this.shortMonthNames[m - 1]}`;
  },

  formatChartDayLong(iso) {
    if (!this.isValidIsoDate(iso)) return iso || '-';
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} ${this.monthNames[m - 1]} ${y}`;
  },

  getTypeInfo(type) {
    return this.adTypes.find(t => t.key === type) || this.adTypes[0];
  },

  getAdVisual(item) {
    const typeInfo = this.getTypeInfo(item?.ad_type);
    const name = String(item?.name || '').toLocaleLowerCase('tr-TR');

    if (item?.ad_type === 'Reklam Dışı' || /reklam dışı|organik|referans/i.test(name)) {
      return { cls: 'is-organic', icon: 'ri-user-heart-line' };
    }
    if (item?.ad_type === 'Wp' || /whatsapp|\bwp\b/i.test(name)) {
      return { cls: 'is-wp', icon: 'ri-whatsapp-line' };
    }
    if (/instagram|\bdm\b|reels/i.test(name) && !/\bform\b/i.test(name)) {
      return { cls: 'is-instagram', icon: 'ri-instagram-line' };
    }
    if (/google|web|arama|seo/i.test(name)) {
      return { cls: 'is-google', icon: 'ri-google-line' };
    }
    if (/\bform\b|lead/i.test(name)) {
      return { cls: 'is-form', icon: 'ri-survey-line' };
    }
    if (/yüz|germe|botoks|botox|dolgu|gençlik|aşı|cilt|mezoterapi|prp|medikal/i.test(name)) {
      return { cls: 'is-aesthetic', icon: 'ri-sparkling-2-line' };
    }
    if (/burun|rinoplasti|kbb/i.test(name)) {
      return { cls: 'is-clinic', icon: 'ri-stethoscope-line' };
    }
    return { cls: typeInfo.cls, icon: typeInfo.icon };
  },

  localToday() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  calcDaysPreview(startDate, endDate = null) {
    if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return 0;
    const endStr = (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate)) ? endDate : this.localToday();
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const [ey, em, ed] = endStr.split('-').map(Number);
    const diff = Math.floor((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000) + 1;
    return diff > 0 ? diff : 0;
  },

  updateTopBarActions() {
    const isAdmin = App.user?.role === 'admin';
    const alertStateCls = this.overdueCount > 0 ? 'has-critical' : (this.alertCount > 0 ? 'has-warning' : 'is-clear');
    const alertIcon = this.overdueCount > 0 ? 'ri-alarm-warning-line' : 'ri-notification-3-line';
    App.setTopBarActions(`
      <button type="button" class="btn-alerts-top ${alertStateCls}" onclick="Ads.showAlertsModal()" title="Uyarılar ve unutulan işlemler">
        <i class="${alertIcon}"></i>
        <span>Uyarılar</span>
        ${this.alertCount > 0 ? `<span class="alerts-count-badge">${this.alertCount}</span>` : ''}
      </button>
      ${isAdmin ? `
        <button type="button" class="btn btn-manager-gold ${this.view === 'manager' ? 'is-active' : ''}" onclick="Ads.toggleManager()">
          <i class="ri-shield-user-line"></i> Yönetici Ekranı
        </button>
      ` : ''}
      <button type="button" class="btn btn-primary" onclick="Ads.showForm()">
        <i class="ri-add-line"></i> Reklam Ekle
      </button>
    `);
  },

  daysDiff(fromIso, toIso) {
    if (!this.isValidIsoDate(fromIso) || !this.isValidIsoDate(toIso)) return 0;
    const [fy, fm, fd] = fromIso.split('-').map(Number);
    const [ty, tm, td] = toIso.split('-').map(Number);
    return Math.floor((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
  },

  computeAlerts(adsList = [], peopleList = [], todayStr = '') {
    const today = this.isValidIsoDate(todayStr) ? todayStr : this.localToday();
    const alerts = [];
    const overduePersonIds = new Set();

    (peopleList || []).forEach(p => {
      const adName = p.ad_name || 'Reklam';
      const status = p.status || 'Randevu';
      const isClosed = status === 'İşlem Yapıldı' || status === 'İptal';
      const procDate = this.isValidIsoDate(p.procedure_date) ? p.procedure_date : null;
      const contactDate = this.isValidIsoDate(p.contact_date) ? p.contact_date : null;
      const procLabel = p.procedure ? ` · ${p.procedure}` : '';

      if (!isClosed) {
        if (procDate && procDate < today) {
          const days = this.daysDiff(procDate, today);
          overduePersonIds.add(p.id);
          alerts.push({
            id: `proc-${p.id}`,
            category: 'overdue',
            severity: 'critical',
            delayDays: days,
            title: p.full_name || 'İsimsiz Kişi',
            badge: 'İşlem Tarihi Geçti',
            delayText: `${days} gün geçti`,
            subtitle: `${adName} · Planlanan: ${App.formatDate(procDate)}${procLabel}`,
            person: p
          });
        } else if (contactDate && contactDate < today) {
          const days = this.daysDiff(contactDate, today);
          overduePersonIds.add(p.id);
          alerts.push({
            id: `appt-${p.id}`,
            category: 'overdue',
            severity: 'critical',
            delayDays: days,
            title: p.full_name || 'İsimsiz Kişi',
            badge: 'Randevu Tarihi Geçti',
            delayText: `${days} gün geçti`,
            subtitle: `${adName} · Randevu: ${App.formatDate(contactDate)}${procLabel}`,
            person: p
          });
        } else if (procDate === today || contactDate === today) {
          alerts.push({
            id: `today-${p.id}`,
            category: 'today',
            severity: 'warning',
            delayDays: 0,
            title: p.full_name || 'İsimsiz Kişi',
            badge: procDate === today ? 'Bugün İşlem Var' : 'Bugün Randevu Var',
            delayText: 'Bugün',
            subtitle: `${adName}${procLabel}${p.phone ? ` · ${p.phone}` : ''}`,
            person: p
          });
        }
      }
    });

    const catOrder = { overdue: 0, today: 1 };
    alerts.sort((a, b) => {
      const co = (catOrder[a.category] ?? 9) - (catOrder[b.category] ?? 9);
      if (co !== 0) return co;
      return (b.delayDays || 0) - (a.delayDays || 0);
    });

    this.alerts = alerts;
    this.alertCount = alerts.length;
    this.overdueCount = alerts.filter(a => a.category === 'overdue').length;
    return alerts;
  },

  async refreshAlerts(adsData = null) {
    try {
      const calReq = App.api('/api/ads/calendar');
      const adsReq = adsData
        ? Promise.resolve({ items: adsData })
        : (this.items.length ? Promise.resolve({ items: this.items }) : App.api('/api/ads'));
      const [calData, adResp] = await Promise.all([calReq, adsReq]);
      if (!this.items.length && Array.isArray(adResp.items)) {
        this.items = adResp.items;
      }
      this.computeAlerts(adResp.items || [], calData.items || [], calData.today || this.localToday());
      if (App.currentPage === 'ads') {
        this.updateTopBarActions();
      }
      return this.alerts;
    } catch {
      return this.alerts;
    }
  },

  async checkStartupAlerts() {
    if (this._startupPopupShown) return;
    this._startupPopupShown = true;
    await this.refreshAlerts();
    if (this.alerts.length > 0) {
      this.showAlertsModal('all', true);
    }
  },

  renderAdCard(item) {
    const typeInfo = this.getTypeInfo(item.ad_type);
    const visual = this.getAdVisual(item);
    const isOrganic = item.ad_type === 'Reklam Dışı';
    const totalAppts = Number(item.total_appointments || 0);
    const dateText = !isOrganic && item.start_date
      ? `${App.formatDate(item.start_date)}${item.end_date ? ' – ' + App.formatDate(item.end_date) : ''}${item.active_days > 0 ? ' · ' + item.active_days + ' gün' : ''}`
      : typeInfo.fullLabel;

    return `
      <article class="ad-v2-card ${visual.cls} ${item.status === 'Durduruldu' ? 'is-stopped' : ''}">
        <div class="ad-v2-header">
          <div class="ad-v2-top" onclick="Ads.openAd(${item.id})">
            <div class="ad-v2-head-left">
              <div class="ad-v2-icon ${visual.cls}">
                <i class="${visual.icon}"></i>
              </div>
              <div class="ad-v2-title-wrap">
                <div class="ad-v2-title-line">
                  <h3>${App.escape(item.name)}</h3>
                  <span class="ad-type-badge ${typeInfo.cls}">${App.escape(typeInfo.label)}</span>
                  ${!isOrganic ? App.statusBadge(item.status) : '<span class="ad-type-badge is-organic">Organik</span>'}
                </div>
                <p class="ad-v2-sub"><i class="ri-calendar-line"></i> ${App.escape(dateText)}</p>
                ${item.notes ? `<p class="ad-v2-notes">${App.escape(item.notes)}</p>` : ''}
              </div>
            </div>
          </div>

          <div class="ad-v2-actions">
            <button type="button" class="ad-v2-people-pill" onclick="Ads.openAd(${item.id})" title="Kişileri Gör">
              <i class="ri-user-3-line"></i>
              <strong>${totalAppts}</strong> Kişi
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="Ads.openAd(${item.id})">
              <i class="ri-team-line"></i> Kişileri Gör
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="Ads.showPersonForm(${item.id})">
              <i class="ri-user-add-line"></i> Kişi Ekle
            </button>
            <button type="button" class="btn-icon" onclick="Ads.showForm(${item.id})" title="Düzenle">
              <i class="ri-pencil-line"></i>
            </button>
            <button type="button" class="btn-icon danger" onclick="Ads.remove(${item.id})" title="Sil">
              <i class="ri-delete-bin-line"></i>
            </button>
          </div>
        </div>
      </article>
    `;
  },

  async render() {
    if (this.view === 'manager') {
      return this.renderManagerView();
    }
    if (this.view === 'people' && this.selectedAdId) {
      return this.renderAdPeople(this.selectedAdId);
    }

    const data = await App.api('/api/ads');
    this.items = data.items || [];
    this.overdueCount = Number(data.totalOverdue || 0);
    this.updateTopBarActions();

    const paidAds = this.items.filter(i => i.ad_type !== 'Reklam Dışı');
    const organicAds = this.items.filter(i => i.ad_type === 'Reklam Dışı');
    const activeCount = paidAds.filter(i => i.status === 'Aktif').length;
    const totalPeople = this.items.reduce((sum, i) => sum + Number(i.total_appointments || 0), 0);

    document.getElementById('page-content').innerHTML = `
      <div class="ads-board animate-fade-in">
        <div class="ads-summary-strip">
          <div class="ads-strip-pill is-active-ads">
            <span class="ads-strip-dot"></span>
            <strong>${activeCount}</strong> Aktif Reklam
          </div>
          <div class="ads-strip-pill is-people">
            <i class="ri-group-line"></i>
            Toplam <strong>${totalPeople}</strong> Kayıtlı Kişi
          </div>
          ${this.overdueCount > 0 ? `
            <button type="button" class="ads-strip-pill is-overdue" onclick="Ads.showOverdueModal()">
              <i class="ri-alarm-warning-line"></i>
              <strong>${this.overdueCount}</strong> Güncelleme Bekliyor
            </button>
          ` : ''}
        </div>

        ${paidAds.length ? `
          <div class="ads-card-grid">
            ${paidAds.map(item => this.renderAdCard(item)).join('')}
          </div>
        ` : `
          <div class="ad-v2-empty">
            <div class="ad-v2-empty-icon"><i class="ri-advertisement-line"></i></div>
            <h3>Henüz reklam eklenmemiş</h3>
            <p>Üstteki <strong>+ Reklam Ekle</strong> butonuna tıklayarak ilk reklamınızı oluşturabilirsiniz.</p>
            <button type="button" class="btn btn-primary" onclick="Ads.showForm()">
              <i class="ri-add-line"></i> İlk Reklamı Ekle
            </button>
          </div>
        `}

        <section class="ads-organic-section">
          ${organicAds.length ? `
            <div class="ads-card-grid">
              ${organicAds.map(item => this.renderAdCard(item)).join('')}
            </div>
          ` : `
            <div class="ads-organic-empty">
              <span>Henüz reklam dışı kaynak eklenmemiş.</span>
              <button type="button" class="btn btn-outline btn-sm" onclick="Ads.showForm(null, 'Reklam Dışı')">
                <i class="ri-add-line"></i> Kaynak Ekle
              </button>
            </div>
          `}
        </section>
      </div>
    `;

    this.refreshAlerts(this.items);
  },

  async openAd(adId) {
    this.view = 'people';
    this.selectedAdId = adId;
    this.personFilter = 'all';
    this.personProcedureFilter = 'all';
    await this.renderAdPeople(adId);
  },

  async openManager(tab = null) {
    this.view = 'manager';
    if (tab === 'maliyet' || tab === 'takvim') this.managerTab = tab;
    this.selectedAdId = null;
    await this.renderManagerView();
  },

  async toggleManager() {
    if (this.view === 'manager') {
      await this.backToList();
    } else {
      await this.openManager();
    }
  },

  async backToList() {
    this.view = 'list';
    this.selectedAdId = null;
    this.selectedAd = null;
    this.people = [];
    this.personFilter = 'all';
    this.personProcedureFilter = 'all';
    await this.render();
  },

  setPersonFilter(filterKey) {
    this.personFilter = filterKey;
    this.renderAdPeopleContent();
  },

  setPersonProcedureFilter(value) {
    this.personProcedureFilter = value || 'all';
    this.renderAdPeopleContent();
  },

  async renderAdPeople(adId) {
    this.updateTopBarActions();
    try {
      const data = await App.api(`/api/ads/${adId}/people`);
      this.selectedAd = data.ad;
      this.people = data.items || [];
    } catch (error) {
      this.view = 'list';
      this.selectedAdId = null;
      App.notify(error.message || 'Reklam bulunamadı.', 'error');
      return this.render();
    }
    this.renderAdPeopleContent();
  },

  renderAdPeopleContent() {
    const adId = this.selectedAdId;
    const ad = this.selectedAd || {};
    const typeInfo = this.getTypeInfo(ad.ad_type);
    const isOrganic = ad.ad_type === 'Reklam Dışı';
    const total = this.people.length;
    const pendingCount = this.people.filter(p => p.status !== 'İşlem Yapıldı' && p.status !== 'İptal').length;
    const completedCount = this.people.filter(p => p.status === 'İşlem Yapıldı').length;
    const cancelledCount = this.people.filter(p => p.status === 'İptal').length;

    const procCounts = {};
    if (isOrganic) {
      this.people.forEach(p => {
        const key = String(p.procedure || '').trim();
        if (key) procCounts[key] = (procCounts[key] || 0) + 1;
      });
    }
    const presetSet = new Set(this.getAllProcedures());
    const extraCustomProcs = Object.keys(procCounts).filter(name => !presetSet.has(name));

    const filtered = this.people.filter(p => {
      const statusOk = this.personFilter === 'all'
        ? true
        : (this.personFilter === 'Randevu' ? (p.status !== 'İşlem Yapıldı' && p.status !== 'İptal') : p.status === this.personFilter);
      if (!statusOk) return false;
      if (isOrganic && this.personProcedureFilter !== 'all') {
        return String(p.procedure || '').trim() === this.personProcedureFilter;
      }
      return true;
    });

    const getStatusCls = status => {
      if (status === 'İşlem Yapıldı') return 'is-status-done';
      if (status === 'İptal') return 'is-status-cancelled';
      return 'is-status-randevu';
    };

    document.getElementById('page-content').innerHTML = `
      <div class="ads-board animate-fade-in">
        <div class="ads-v2-banner">
          <div class="ads-v2-banner-left">
            <button type="button" class="btn btn-outline" onclick="Ads.backToList()">
              <i class="ri-arrow-left-line"></i> Reklamlara Dön
            </button>
            <div class="ads-v2-banner-title">
              <h2>${App.escape(ad.name || 'Reklam')}</h2>
              <div class="ads-v2-banner-badges">
                <span class="ad-type-badge ${typeInfo.cls}"><i class="${typeInfo.icon}"></i> ${App.escape(typeInfo.fullLabel)}</span>
                ${ad.ad_type !== 'Reklam Dışı' ? App.statusBadge(ad.status || 'Aktif') : ''}
              </div>
            </div>
          </div>
          <button type="button" class="btn btn-primary" onclick="Ads.showPersonForm(${adId})">
            <i class="ri-user-add-line"></i> Kişi Ekle
          </button>
        </div>

        <div class="ads-people-kpi-grid">
          <button type="button" class="ads-people-kpi ${this.personFilter === 'all' ? 'active' : ''}" onclick="Ads.setPersonFilter('all')">
            <div class="ads-people-kpi-icon is-purple"><i class="ri-group-line"></i></div>
            <div><span>Toplam Randevu</span><strong>${total}</strong></div>
          </button>
          <button type="button" class="ads-people-kpi is-wait ${this.personFilter === 'Randevu' ? 'active' : ''}" onclick="Ads.setPersonFilter('Randevu')">
            <div class="ads-people-kpi-icon is-amber"><i class="ri-time-line"></i></div>
            <div><span>Bekliyor</span><strong>${pendingCount}</strong></div>
          </button>
          <button type="button" class="ads-people-kpi is-done ${this.personFilter === 'İşlem Yapıldı' ? 'active' : ''}" onclick="Ads.setPersonFilter('İşlem Yapıldı')">
            <div class="ads-people-kpi-icon is-green"><i class="ri-checkbox-circle-line"></i></div>
            <div><span>İşlem Yapıldı</span><strong>${completedCount}</strong></div>
          </button>
          <button type="button" class="ads-people-kpi is-cancel ${this.personFilter === 'İptal' ? 'active' : ''}" onclick="Ads.setPersonFilter('İptal')">
            <div class="ads-people-kpi-icon is-rose"><i class="ri-close-circle-line"></i></div>
            <div><span>İptal</span><strong>${cancelledCount}</strong></div>
          </button>
        </div>

        ${isOrganic ? `
          <div class="organic-proc-filter-bar">
            <div class="organic-proc-filter-left">
              <i class="ri-service-line"></i>
              <span>Yaptıracağı İşlem</span>
            </div>
            <div class="organic-proc-filter-controls">
              <select class="form-select organic-proc-filter-select" onchange="Ads.setPersonProcedureFilter(this.value)" aria-label="Yaptıracağı işleme göre filtrele">
                <option value="all" ${this.personProcedureFilter === 'all' ? 'selected' : ''}>Tüm İşlemler (${total})</option>
                ${this.renderProcedureOptgroups(this.personProcedureFilter, procCounts)}
                ${extraCustomProcs.length ? `
                  <optgroup label="Diğer Kayıtlar">
                    ${extraCustomProcs.map(name => `<option value="${App.attr(name)}" ${this.personProcedureFilter === name ? 'selected' : ''}>${App.escape(name)} (${procCounts[name]})</option>`).join('')}
                  </optgroup>
                ` : ''}
              </select>
              ${this.personProcedureFilter !== 'all' ? `
                <button type="button" class="btn btn-outline btn-sm" onclick="Ads.setPersonProcedureFilter('all')">
                  <i class="ri-close-line"></i> Temizle
                </button>
              ` : ''}
            </div>
          </div>
        ` : ''}

        ${filtered.length ? `
          <div class="ads-table-card">
            <div class="data-table-wrapper">
              <table class="data-table ads-people-table">
                <thead>
                  <tr>
                    <th>Ad Soyad</th>
                    <th>Telefon</th>
                    <th>${isOrganic ? 'Yaptıracağı İşlem' : 'İşlem'}</th>
                    <th>Randevu / İşlem Tarihi</th>
                    <th>Durum</th>
                    <th>Not</th>
                    <th>Yönetim</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map(person => {
                    const currentStatus = this.personStatuses.includes(person.status) ? person.status : 'Randevu';
                    return `
                      <tr>
                        <td><strong class="ads-person-name">${App.escape(person.full_name)}</strong></td>
                        <td><span class="ads-person-phone">${App.escape(person.phone || '-')}</span></td>
                        <td>${person.procedure ? `<span class="ads-proc-badge">${App.escape(person.procedure)}</span>` : '<span class="text-muted">-</span>'}</td>
                        <td>
                          <div>${person.contact_date ? App.formatDate(person.contact_date) : App.formatDate(person.created_at)}</div>
                          ${person.procedure_date ? `<small class="ads-proc-date-tag">💰 İşlem: ${App.formatDate(person.procedure_date)}</small>` : ''}
                        </td>
                        <td>
                          <select class="form-select ad-status-select ${getStatusCls(currentStatus)}" onchange="Ads.updatePersonStatus(${adId}, ${person.id}, this.value)">
                            ${this.personStatuses.map(st => `<option value="${App.attr(st)}" ${currentStatus === st ? 'selected' : ''}>${App.escape(st)}</option>`).join('')}
                          </select>
                        </td>
                        <td><span class="ads-person-note-full" title="${App.attr(person.notes || '')}">${App.escape(person.notes || '-')}</span></td>
                        <td class="actions">
                          <button type="button" class="btn-icon" onclick="Ads.showPersonForm(${adId}, ${person.id})" title="Düzenle"><i class="ri-pencil-line"></i></button>
                          <button type="button" class="btn-icon danger" onclick="Ads.removePerson(${adId}, ${person.id})" title="Sil"><i class="ri-delete-bin-line"></i></button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : `
          <div class="ad-v2-empty">
            <div class="ad-v2-empty-icon"><i class="ri-user-search-line"></i></div>
            <h3>${this.people.length ? 'Bu durumda kişi bulunamadı' : 'Bu reklamda henüz kişi yok'}</h3>
            <p>${this.people.length ? 'Diğer durum kartlarına tıklayarak tüm kişileri görebilirsiniz.' : 'Sağ üstteki Kişi Ekle butonundan randevu veya hasta kaydı ekleyebilirsiniz.'}</p>
            ${!this.people.length ? `
              <button type="button" class="btn btn-primary" onclick="Ads.showPersonForm(${adId})">
                <i class="ri-user-add-line"></i> İlk Kişiyi Ekle
              </button>
            ` : ''}
          </div>
        `}
      </div>
    `;
  },

  setManagerTab(tab) {
    this.managerTab = tab === 'takvim' ? 'takvim' : 'maliyet';
    this.renderManagerView();
  },

  async renderManagerView() {
    this.updateTopBarActions();
    const activeTab = this.managerTab === 'takvim' ? 'takvim' : 'maliyet';

    document.getElementById('page-content').innerHTML = `
      <div class="ads-board ads-manager-wide animate-fade-in">
        <div class="ads-v2-banner">
          <div class="ads-v2-banner-left">
            <button type="button" class="btn btn-outline" onclick="Ads.backToList()">
              <i class="ri-arrow-left-line"></i> Reklamlara Dön
            </button>
            <div class="ads-v2-banner-title">
              <h2>Yönetici Ekranı</h2>
            </div>
          </div>
        </div>

        <div class="mgr-tabs-bar" role="tablist">
          <button type="button" role="tab" aria-selected="${activeTab === 'maliyet'}" class="mgr-tab-btn ${activeTab === 'maliyet' ? 'active' : ''}" onclick="Ads.setManagerTab('maliyet')">
            <i class="ri-wallet-3-line"></i>
            <span>Maliyet</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeTab === 'takvim'}" class="mgr-tab-btn ${activeTab === 'takvim' ? 'active' : ''}" onclick="Ads.setManagerTab('takvim')">
            <i class="ri-calendar-2-line"></i>
            <span>Takvim</span>
          </button>
        </div>

        <div id="mgr-tab-content" class="mgr-tab-panel">
          <div class="page-loader"><i class="ri-loader-4-line"></i><span>Yükleniyor...</span></div>
        </div>
      </div>
    `;

    if (activeTab === 'takvim') {
      await this.renderManagerCalendarTab();
    } else {
      await this.renderManagerCostTab();
    }
  },

  setCostPreset(preset) {
    const dayMap = { '7d': 7, '14d': 14, '21d': 21, '30d': 30 };
    if (preset === 'all' || !dayMap[preset]) {
      this.costRangePreset = 'all';
      this.costStartDate = '';
      this.costEndDate = '';
    } else {
      const days = dayMap[preset];
      const end = this.localToday();
      const start = this.addIsoDays(end, -(days - 1));
      this.costRangePreset = preset;
      this.costStartDate = start;
      this.costEndDate = end;
    }
    this.renderManagerCostTab();
  },

  applyCostDateFilter() {
    let start = document.getElementById('mgr-cost-start')?.value || '';
    let end = document.getElementById('mgr-cost-end')?.value || '';
    if (!start && !end) {
      this.costRangePreset = 'all';
      this.costStartDate = '';
      this.costEndDate = '';
      return this.renderManagerCostTab();
    }
    if (!end) end = this.localToday();
    if (!start) start = end;
    if (start > end) {
      const tmp = start;
      start = end;
      end = tmp;
    }
    this.costStartDate = start;
    this.costEndDate = end;
    this.costRangePreset = 'custom';
    this.renderManagerCostTab();
  },

  clearCostDateFilter() {
    this.costRangePreset = 'all';
    this.costStartDate = '';
    this.costEndDate = '';
    this.renderManagerCostTab();
  },

  toggleCostAd(id) {
    const idx = this.expandedCostIds.indexOf(id);
    if (idx === -1) {
      this.expandedCostIds.push(id);
    } else {
      this.expandedCostIds.splice(idx, 1);
    }
    this.renderCostList();
  },

  async renderManagerCostTab() {
    const hasRange = this.isValidIsoDate(this.costStartDate) && this.isValidIsoDate(this.costEndDate);
    const url = hasRange
      ? `/api/ads?startDate=${encodeURIComponent(this.costStartDate)}&endDate=${encodeURIComponent(this.costEndDate)}`
      : '/api/ads';
    const data = await App.api(url);
    this.items = data.items || [];
    this.overdueCount = Number(data.totalOverdue || 0);
    this.updateTopBarActions();
    this.renderCostList();
    this.refreshAlerts();
  },

  renderCostList() {
    const container = document.getElementById('mgr-tab-content');
    if (!container) return;

    const hasRange = this.isValidIsoDate(this.costStartDate) && this.isValidIsoDate(this.costEndDate);
    const dayCount = hasRange ? (this.daysDiff(this.costStartDate, this.costEndDate) + 1) : 0;
    const presets = [
      { key: 'all', label: 'Tümü' },
      { key: '7d', label: '1 Hafta' },
      { key: '14d', label: '2 Hafta' },
      { key: '21d', label: '3 Hafta' },
      { key: '30d', label: '1 Ay' }
    ];

    const filterBarHtml = `
      <div class="cost-filter-bar">
        <div class="cost-filter-row">
          <div class="cost-filter-presets" role="group" aria-label="Hızlı tarih aralığı">
            ${presets.map(p => `
              <button type="button" class="cost-preset-btn ${this.costRangePreset === p.key ? 'active' : ''}" onclick="Ads.setCostPreset('${p.key}')">${p.label}</button>
            `).join('')}
          </div>

          <div class="cost-filter-dates">
            <input type="date" id="mgr-cost-start" value="${App.attr(this.costStartDate)}" aria-label="Başlangıç tarihi">
            <span class="cost-date-sep">–</span>
            <input type="date" id="mgr-cost-end" value="${App.attr(this.costEndDate)}" aria-label="Bitiş tarihi">
            <button type="button" class="btn btn-primary btn-sm" onclick="Ads.applyCostDateFilter()">
              <i class="ri-filter-3-line"></i> Uygula
            </button>
            ${this.costRangePreset !== 'all' ? `
              <button type="button" class="btn btn-outline btn-sm" onclick="Ads.clearCostDateFilter()" title="Filtreyi temizle">
                <i class="ri-close-line"></i> Temizle
              </button>
            ` : ''}
          </div>
        </div>

        <div class="cost-filter-summary">
          <i class="ri-calendar-2-line"></i>
          ${hasRange ? `
            <span>Seçili Aralık: <strong>${App.escape(this.formatChartDayLong(this.costStartDate))} – ${App.escape(this.formatChartDayLong(this.costEndDate))}</strong></span>
            <span class="cost-filter-days-pill">${dayCount} gün</span>
          ` : `
            <span>Gösterilen Aralık: <strong>Tüm Zamanlar</strong></span>
            <span class="cost-filter-days-pill">Başlangıçtan bugüne</span>
          `}
        </div>
      </div>
    `;

    if (!this.items.length) {
      container.innerHTML = `
        ${filterBarHtml}
        <div class="ad-v2-empty">
          <div class="ad-v2-empty-icon"><i class="ri-wallet-3-line"></i></div>
          <h3>Henüz reklam eklenmemiş</h3>
          <p>Reklam eklendiğinde burada her biri ayrı kutu olarak listelenir.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      ${filterBarHtml}
      <div class="cost-ad-list">
        ${this.items.map(item => {
          const typeInfo = this.getTypeInfo(item.ad_type);
          const visual = this.getAdVisual(item);
          const isOrganic = item.ad_type === 'Reklam Dışı';
          const isOpen = this.expandedCostIds.includes(item.id);
          const totalSpent = Number(item.total_spent || 0);
          const totalAppts = Number(item.total_appointments || 0);
          const totalDone = Number(item.completed_count || 0);
          const cpa = item.cost_per_appointment > 0 ? App.formatCurrency(item.cost_per_appointment) : '-';
          const cpp = item.cost_per_procedure !== null ? App.formatCurrency(item.cost_per_procedure) : '-';

          return `
            <article class="cost-ad-card ${visual.cls} ${isOpen ? 'is-open' : ''}">
              <div class="cost-ad-header-row">
                <button type="button" class="cost-ad-header" aria-expanded="${isOpen}" onclick="Ads.toggleCostAd(${item.id})">
                  <div class="cost-ad-head-left">
                    <div class="ad-v2-icon ${visual.cls}"><i class="${visual.icon}"></i></div>
                    <div class="cost-ad-title-wrap">
                      <div class="cost-ad-title-line">
                        <h3>${App.escape(item.name)}</h3>
                        <span class="ad-type-badge ${typeInfo.cls}">${App.escape(typeInfo.label)}</span>
                        ${!isOrganic ? App.statusBadge(item.status) : '<span class="ad-type-badge is-organic">Organik</span>'}
                      </div>
                    </div>
                  </div>
                </button>
                <div class="cost-ad-header-actions">
                  <button type="button" class="btn-cost-chart" onclick="Ads.openCostChart(${item.id})" title="Maliyet Grafiğini Gör">
                    <i class="ri-line-chart-line"></i>
                    <span>Grafik</span>
                  </button>
                  <button type="button" class="btn-icon danger" onclick="Ads.remove(${item.id})" title="Reklamı Sil">
                    <i class="ri-delete-bin-line"></i>
                  </button>
                  <button type="button" class="cost-ad-chevron" onclick="Ads.toggleCostAd(${item.id})" title="${isOpen ? 'Kapat' : 'Aç'}">
                    <i class="${isOpen ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}"></i>
                  </button>
                </div>
              </div>

              ${isOpen ? `
                <div class="cost-ad-body">
                  <div class="cost-metrics-grid">
                    <div class="cost-metric-box is-cost-total">
                      <span class="cost-metric-label"><i class="ri-wallet-3-line"></i> Toplam Maliyet</span>
                      <strong class="cost-metric-val">${App.formatCurrency(totalSpent)}</strong>
                    </div>
                    <div class="cost-metric-box is-cost-appt">
                      <span class="cost-metric-label"><i class="ri-calendar-check-line"></i> Randevu Sayısı</span>
                      <strong class="cost-metric-val">${totalAppts}</strong>
                    </div>
                    <div class="cost-metric-box is-cost-done">
                      <span class="cost-metric-label"><i class="ri-checkbox-circle-line"></i> İşlem Sayısı</span>
                      <strong class="cost-metric-val">${totalDone}</strong>
                    </div>
                    <div class="cost-metric-box is-cost-cpa">
                      <span class="cost-metric-label"><i class="ri-price-tag-3-line"></i> Randevu Başına Maliyet</span>
                      <strong class="cost-metric-val">${cpa}</strong>
                    </div>
                    <div class="cost-metric-box is-cost-cpp">
                      <span class="cost-metric-label"><i class="ri-funds-box-line"></i> İşlem Başına Maliyet</span>
                      <strong class="cost-metric-val">${cpp}</strong>
                    </div>
                  </div>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;
  },

  destroyCostChart() {
    if (this.costChartInstance) {
      try { this.costChartInstance.destroy(); } catch { /* sessiz */ }
      this.costChartInstance = null;
    }
  },

  buildCostSeries(targetAds, people, rangeDays = 'all') {
    const today = this.localToday();
    const ads = (targetAds || []).map(ad => {
      const isOrganic = ad.ad_type === 'Reklam Dışı';
      const dailyBudget = isOrganic ? 0 : Math.max(0, Number(ad.daily_budget || 0));
      const rawStart = this.isValidIsoDate(ad.start_date)
        ? ad.start_date
        : (this.isValidIsoDate(String(ad.created_at || '').slice(0, 10)) ? String(ad.created_at).slice(0, 10) : today);
      const rawEnd = this.isValidIsoDate(ad.end_date) ? ad.end_date : today;
      const adEnd = rawEnd > today ? today : rawEnd;
      const adStart = rawStart > adEnd ? adEnd : rawStart;
      return { id: ad.id, isOrganic, dailyBudget, adStart, adEnd };
    });

    const isOrganicOnly = ads.length > 0 && ads.every(a => a.isOrganic);
    const dailyBudgetSum = ads.reduce((s, a) => s + a.dailyBudget, 0);

    const seriesEnd = ads.length
      ? ads.reduce((max, a) => (a.adEnd > max ? a.adEnd : max), ads[0].adEnd)
      : today;
    const minAdStart = ads.length
      ? ads.reduce((min, a) => (a.adStart < min ? a.adStart : min), ads[0].adStart)
      : today;
    const earliestAllowed = this.addIsoDays(seriesEnd, -365);
    const seriesStart = minAdStart < earliestAllowed ? earliestAllowed : minAdStart;

    const adIdSet = new Set(ads.map(a => Number(a.id)));
    const dailyAppts = {};
    const dailyDone = {};
    let initialAppts = 0;
    let initialDone = 0;

    (people || []).forEach(p => {
      if (p.ad_id !== undefined && adIdSet.size && !adIdSet.has(Number(p.ad_id))) return;
      const createdDate = this.isValidIsoDate(String(p.created_at || '').slice(0, 10))
        ? String(p.created_at).slice(0, 10)
        : seriesEnd;
      let apptDate = this.isValidIsoDate(p.contact_date) ? p.contact_date : createdDate;
      if (apptDate > seriesEnd) {
        apptDate = createdDate <= seriesEnd ? createdDate : seriesEnd;
      }

      if (apptDate < seriesStart) {
        initialAppts += 1;
      } else {
        dailyAppts[apptDate] = (dailyAppts[apptDate] || 0) + 1;
      }

      if (p.status === 'İşlem Yapıldı') {
        let doneDate = this.isValidIsoDate(p.procedure_date) ? p.procedure_date : apptDate;
        if (doneDate > seriesEnd) {
          doneDate = apptDate <= seriesEnd ? apptDate : seriesEnd;
        }
        if (doneDate < seriesStart) {
          initialDone += 1;
        } else {
          dailyDone[doneDate] = (dailyDone[doneDate] || 0) + 1;
        }
      }
    });

    const allPoints = [];
    let cumSpend = 0;
    let cumAppts = initialAppts;
    let cumDone = initialDone;
    let cursor = seriesStart;
    let dayNum = 1;

    while (cursor <= seriesEnd && dayNum <= 370) {
      let daySpend = 0;
      ads.forEach(a => {
        if (!a.isOrganic && cursor >= a.adStart && cursor <= a.adEnd) {
          daySpend += a.dailyBudget;
        }
      });
      cumSpend += daySpend;
      cumAppts += dailyAppts[cursor] || 0;
      cumDone += dailyDone[cursor] || 0;

      const cpa = (!isOrganicOnly && cumAppts > 0) ? Number((cumSpend / cumAppts).toFixed(2)) : null;
      const cpp = (!isOrganicOnly && cumDone > 0) ? Number((cumSpend / cumDone).toFixed(2)) : null;

      allPoints.push({
        date: cursor,
        dayNum,
        shortLabel: this.formatChartDayShort(cursor),
        longLabel: this.formatChartDayLong(cursor),
        spend: Number(cumSpend.toFixed(2)),
        daySpend: Number(daySpend.toFixed(2)),
        appts: cumAppts,
        done: cumDone,
        cpa,
        cpp
      });

      cursor = this.addIsoDays(cursor, 1);
      dayNum += 1;
    }

    const latest = allPoints.length ? allPoints[allPoints.length - 1] : {
      date: today, dayNum: 0, shortLabel: '-', longLabel: '-', spend: 0, appts: 0, done: 0, cpa: null, cpp: null
    };

    let points = allPoints;
    if (rangeDays === 'custom' && this.isValidIsoDate(this.costStartDate) && this.isValidIsoDate(this.costEndDate)) {
      const sliced = allPoints.filter(p => p.date >= this.costStartDate && p.date <= this.costEndDate);
      points = sliced.length ? sliced : allPoints;
    } else {
      const numericRange = Number(rangeDays);
      if (rangeDays !== 'all' && Number.isFinite(numericRange) && numericRange > 0 && allPoints.length > numericRange) {
        points = allPoints.slice(-numericRange);
      }
    }

    return {
      points,
      latest,
      totalDays: allPoints.length,
      dailyBudgetSum: Number(dailyBudgetSum.toFixed(2)),
      isOrganicOnly
    };
  },

  async openCostChart(target = 'all', range = null) {
    const presetToChart = { '7d': 7, '14d': 14, '21d': 21, '30d': 30, 'custom': 'custom', 'all': 'all' };
    const resolvedRange = range !== null ? range : (presetToChart[this.costRangePreset] ?? 'all');
    this.costChartTarget = target;
    this.costChartRange = resolvedRange;
    this.destroyCostChart();

    if (!this.items.length) {
      const adData = await App.api('/api/ads');
      this.items = adData.items || [];
    }

    const selectedAd = target === 'all' ? null : this.items.find(a => Number(a.id) === Number(target));
    const title = selectedAd ? `${selectedAd.name} — Maliyet Grafiği` : 'Maliyet Grafiği';

    App.showModal(title, `
      <div class="cost-chart-modal">
        <div class="page-loader" style="min-height: 280px;">
          <i class="ri-loader-4-line"></i>
          <span>Grafik verileri hazırlanıyor...</span>
        </div>
      </div>
    `, { wide: true });

    try {
      const people = await this.fetchCostChartPeople(target);
      this.renderCostChartModal(target, people);
    } catch (error) {
      const body = document.getElementById('modal-body');
      if (body) {
        body.innerHTML = `<div class="cost-chart-modal"><div class="form-error">${App.escape(error.message || 'Grafik yüklenemedi.')}</div></div>`;
      }
    }
  },

  async fetchCostChartPeople(target) {
    if (target === 'all') {
      const data = await App.api('/api/ads/calendar');
      return data.items || [];
    }
    const data = await App.api(`/api/ads/${target}/people`);
    return (data.items || []).map(p => ({ ...p, ad_id: p.ad_id ?? Number(target) }));
  },

  async changeCostChartTarget(value) {
    const nextTarget = value === 'all' ? 'all' : Number(value);
    this.costChartTarget = nextTarget;
    const selectedAd = nextTarget === 'all' ? null : this.items.find(a => Number(a.id) === Number(nextTarget));
    const titleEl = document.getElementById('modal-title');
    if (titleEl) {
      titleEl.textContent = selectedAd ? `${selectedAd.name} — Maliyet Grafiği` : 'Maliyet Grafiği';
    }
    const canvasWrap = document.querySelector('.cost-chart-canvas-wrap');
    if (canvasWrap) {
      canvasWrap.innerHTML = `<div class="page-loader" style="min-height: 280px;"><i class="ri-loader-4-line"></i><span>Yükleniyor...</span></div>`;
    }
    try {
      const people = await this.fetchCostChartPeople(nextTarget);
      this.renderCostChartModal(nextTarget, people);
    } catch (error) {
      App.notify(error.message || 'Grafik verileri alınamadı.', 'error');
    }
  },

  setCostChartRange(range) {
    this.costChartRange = range;
    this.renderCostChartModal(this.costChartTarget, this._activeChartPeople || []);
  },

  toggleCostChartDataset(index) {
    const chart = this.costChartInstance;
    if (!chart) return;
    const currentlyVisible = chart.isDatasetVisible(index);
    chart.setDatasetVisibility(index, !currentlyVisible);
    chart.update();
    const btn = document.querySelector(`.cost-legend-btn[data-ds-index="${index}"]`);
    if (btn) btn.classList.toggle('is-muted', currentlyVisible);
  },

  renderCostChartModal(target, people) {
    this._activeChartPeople = people || [];
    this.destroyCostChart();

    const body = document.getElementById('modal-body');
    if (!body) return;

    const targetAds = target === 'all'
      ? this.items.filter(a => a.ad_type !== 'Reklam Dışı')
      : this.items.filter(a => Number(a.id) === Number(target));

    const series = this.buildCostSeries(targetAds, people, this.costChartRange);
    const { points, dailyBudgetSum } = series;
    const hasCpaData = points.some(p => p.cpa !== null);
    const hasCppData = points.some(p => p.cpp !== null);

    const ranges = [
      { key: 7, label: '1 Hafta' },
      { key: 14, label: '2 Hafta' },
      { key: 21, label: '3 Hafta' },
      { key: 30, label: '1 Ay' },
      ...(this.costRangePreset === 'custom' && this.isValidIsoDate(this.costStartDate) && this.isValidIsoDate(this.costEndDate)
        ? [{ key: 'custom', label: 'Seçili Tarih' }]
        : []),
      { key: 'all', label: 'Tümü' }
    ];

    body.innerHTML = `
      <div class="cost-chart-modal">
        <div class="cost-chart-toolbar">
          <div class="cost-chart-select-wrap">
            <i class="ri-advertisement-line"></i>
            <select class="cost-chart-select" onchange="Ads.changeCostChartTarget(this.value)" aria-label="Reklam seçin">
              <option value="all" ${target === 'all' ? 'selected' : ''}>Tüm Reklamlar (Genel)</option>
              ${this.items.map(ad => `
                <option value="${ad.id}" ${Number(target) === Number(ad.id) ? 'selected' : ''}>${App.escape(ad.name)}</option>
              `).join('')}
            </select>
          </div>

          <div class="cost-chart-ranges" role="group" aria-label="Zaman aralığı">
            ${ranges.map(r => `
              <button type="button" class="cost-chart-range-btn ${String(this.costChartRange) === String(r.key) ? 'active' : ''}" onclick="Ads.setCostChartRange(${typeof r.key === 'number' ? r.key : `'${r.key}'`})">${r.label}</button>
            `).join('')}
          </div>
        </div>

        <div class="cost-chart-legend">
          <div class="cost-legend-items">
            <button type="button" class="cost-legend-btn is-red" data-ds-index="0" onclick="Ads.toggleCostChartDataset(0)">
              <span class="cost-legend-line is-red"></span>
              Randevu Başına Maliyet
            </button>
            <button type="button" class="cost-legend-btn is-blue" data-ds-index="1" onclick="Ads.toggleCostChartDataset(1)">
              <span class="cost-legend-line is-blue"></span>
              İşlem Başına Maliyet
            </button>
          </div>
        </div>

        <div class="cost-chart-canvas-wrap">
          <canvas id="cost-trend-chart"></canvas>
        </div>
      </div>
    `;

    const canvas = document.getElementById('cost-trend-chart');
    if (!canvas || typeof Chart === 'undefined') {
      if (canvas) {
        canvas.parentElement.innerHTML = `<div class="cost-chart-note is-warn"><i class="ri-alert-line"></i><span>Grafik kütüphanesi yüklenemedi. Lütfen sayfayı yenileyin.</span></div>`;
      }
      return;
    }

    const ctx = canvas.getContext('2d');
    const redGrad = ctx.createLinearGradient(0, 0, 0, 560);
    redGrad.addColorStop(0, 'rgba(220, 38, 38, 0.16)');
    redGrad.addColorStop(1, 'rgba(220, 38, 38, 0.0)');

    const blueGrad = ctx.createLinearGradient(0, 0, 0, 560);
    blueGrad.addColorStop(0, 'rgba(37, 99, 235, 0.15)');
    blueGrad.addColorStop(1, 'rgba(37, 99, 235, 0.0)');

    const currencyTick = val => new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0
    }).format(Number(val || 0));

    const self = this;
    const singlePoint = points.length <= 2;

    this.costChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: points.map(p => p.shortLabel),
        datasets: [
          {
            label: 'Randevu Başına Maliyet',
            data: points.map(p => p.cpa),
            borderColor: '#dc2626',
            backgroundColor: redGrad,
            borderWidth: 3,
            tension: 0.32,
            fill: true,
            spanGaps: true,
            pointRadius: singlePoint ? 6 : (points.length > 45 ? 0 : 4),
            pointHoverRadius: 7,
            pointBackgroundColor: '#ffffff',
            pointBorderColor: '#dc2626',
            pointBorderWidth: 2.5,
            pointHoverBackgroundColor: '#dc2626',
            pointHoverBorderColor: '#ffffff',
            pointHoverBorderWidth: 2
          },
          {
            label: 'İşlem Başına Maliyet',
            data: points.map(p => p.cpp),
            borderColor: '#2563eb',
            backgroundColor: blueGrad,
            borderWidth: 3,
            tension: 0.32,
            fill: true,
            spanGaps: true,
            pointRadius: singlePoint ? 6 : (points.length > 45 ? 0 : 4),
            pointHoverRadius: 7,
            pointBackgroundColor: '#ffffff',
            pointBorderColor: '#2563eb',
            pointBorderWidth: 2.5,
            pointHoverBackgroundColor: '#2563eb',
            pointHoverBorderColor: '#ffffff',
            pointHoverBorderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            titleColor: '#f8fafc',
            bodyColor: '#e2e8f0',
            footerColor: '#94a3b8',
            borderColor: 'rgba(148, 163, 184, 0.25)',
            borderWidth: 1,
            padding: 13,
            cornerRadius: 12,
            titleFont: { family: 'Inter, sans-serif', size: 13, weight: '700' },
            bodyFont: { family: 'Inter, sans-serif', size: 12.5, weight: '600' },
            footerFont: { family: 'Inter, sans-serif', size: 11.5, weight: '500' },
            displayColors: true,
            boxPadding: 5,
            callbacks: {
              title(items) {
                const idx = items?.[0]?.dataIndex ?? 0;
                const pt = points[idx];
                return pt ? `${pt.longLabel}  (${pt.dayNum}. Gün)` : '';
              },
              label(context) {
                const val = context.parsed.y;
                if (val === null || val === undefined || Number.isNaN(val)) {
                  return ` ${context.dataset.label}: Veri yok`;
                }
                return ` ${context.dataset.label}: ${App.formatCurrency(val)}`;
              },
              afterBody(items) {
                const idx = items?.[0]?.dataIndex ?? 0;
                const pt = points[idx];
                if (!pt) return [];
                return [
                  '',
                  `Toplam Harcama: ${App.formatCurrency(pt.spend)}`,
                  `Kümülatif: ${pt.appts} Randevu · ${pt.done} İşlem`
                ];
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: 'rgba(148, 163, 184, 0.35)' },
            title: {
              display: true,
              text: 'Günler',
              color: '#475569',
              font: { family: 'Inter, sans-serif', size: 12.5, weight: '700' },
              padding: { top: 8 }
            },
            ticks: {
              color: '#64748b',
              font: { family: 'Inter, sans-serif', size: 11.5, weight: '500' },
              autoSkip: true,
              maxTicksLimit: 10,
              maxRotation: 0
            }
          },
          y: {
            beginAtZero: true,
            suggestedMax: (hasCpaData || hasCppData) ? undefined : Math.max(dailyBudgetSum * 5, 1000),
            border: { display: false },
            grid: {
              color: 'rgba(148, 163, 184, 0.22)',
              borderDash: [5, 5]
            },
            title: {
              display: true,
              text: 'Maliyet (₺)',
              color: '#475569',
              font: { family: 'Inter, sans-serif', size: 12.5, weight: '700' },
              padding: { bottom: 8 }
            },
            ticks: {
              color: '#64748b',
              font: { family: 'Inter, sans-serif', size: 11.5, weight: '600' },
              maxTicksLimit: 7,
              callback: value => currencyTick(value)
            }
          }
        }
      }
    });

    // Respect current reference helper usage
    void self;
  },

  shiftCalendarMonth(delta) {
    let month = this.calendarMonth + delta;
    let year = this.calendarYear;
    if (month < 0) { month = 11; year -= 1; }
    if (month > 11) { month = 0; year += 1; }
    this.calendarYear = year;
    this.calendarMonth = month;
    this.renderCalendarGrid();
  },

  goCalendarToday() {
    const now = new Date();
    this.calendarYear = now.getFullYear();
    this.calendarMonth = now.getMonth();
    this.renderCalendarGrid();
  },

  toggleCalendarView(checkbox) {
    this.calendarViewOpen = Boolean(checkbox.checked);
    this.renderCalendarGrid();
  },

  async renderManagerCalendarTab() {
    const data = await App.api('/api/ads/calendar');
    this.calendarItems = data.items || [];
    this.calendarToday = data.today || this.localToday();
    if (this.items.length) {
      this.computeAlerts(this.items, this.calendarItems, this.calendarToday);
    } else {
      this.overdueCount = (data.overdue || []).length;
      this.refreshAlerts();
    }
    this.updateTopBarActions();
    this.renderCalendarGrid();
  },

  renderCalendarGrid() {
    const container = document.getElementById('mgr-tab-content');
    if (!container) return;

    const year = this.calendarYear;
    const month = this.calendarMonth;
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const todayStr = this.calendarToday || this.localToday();

    // Build day -> events map
    const eventsByDate = {};
    const addEvent = (dateStr, ev) => {
      if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
      if (!eventsByDate[dateStr]) eventsByDate[dateStr] = [];
      eventsByDate[dateStr].push(ev);
    };

    let monthApptCount = 0;
    let monthDoneCount = 0;
    let monthPlanCount = 0;

    this.calendarItems.forEach(p => {
      const sourceLabel = p.ad_type === 'Reklam Dışı'
        ? `Reklam Dışı${p.procedure ? ': ' + p.procedure : ''}`
        : p.ad_name;

      // Completed procedure chip (green)
      if (p.status === 'İşlem Yapıldı') {
        const doneDate = p.procedure_date || p.contact_date || (p.created_at ? p.created_at.slice(0, 10) : '');
        if (doneDate.startsWith(monthPrefix)) monthDoneCount += 1;
        addEvent(doneDate, {
          person: p,
          kind: 'done',
          icon: '✅',
          label: `${p.full_name} (${sourceLabel})`
        });
        return;
      }

      // Scheduled procedure date chip (amber 💰)
      if (p.procedure_date && p.status !== 'İptal') {
        if (p.procedure_date.startsWith(monthPrefix)) monthPlanCount += 1;
        addEvent(p.procedure_date, {
          person: p,
          kind: 'planned',
          icon: '💰',
          label: `${p.full_name} (${sourceLabel})`
        });
      }

      // Pending appointment chip (blue 📅)
      if (p.contact_date && p.status !== 'İptal') {
        if (p.contact_date.startsWith(monthPrefix)) monthApptCount += 1;
        addEvent(p.contact_date, {
          person: p,
          kind: 'appt',
          icon: '📅',
          label: `${p.full_name} (${sourceLabel})`
        });
      }
    });

    // Monday-first grid calculation
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startWeekday = (firstOfMonth.getDay() + 6) % 7; // Mon=0..Sun=6
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells = [];
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = month === 0 ? 11 : month - 1;
      const py = month === 0 ? year - 1 : year;
      const dateStr = `${py}-${String(pm + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr, outside: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr, outside: false });
    }
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const nextCount = 7 - remainder;
      for (let d = 1; d <= nextCount; d++) {
        const nm = month === 11 ? 0 : month + 1;
        const ny = month === 11 ? year + 1 : year;
        const dateStr = `${ny}-${String(nm + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        cells.push({ day: d, dateStr, outside: true });
      }
    }

    const weekDays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

    container.innerHTML = `
      <div class="cal-card">
        <div class="cal-header">
          <div class="cal-header-left">
            <div class="cal-icon-box"><i class="ri-calendar-event-line"></i></div>
            <div>
              <h3>Reklam Randevu ve İşlem Takvimi</h3>
              <p>Kişilerin hangi günlerde randevusu ve işlemi olduğunu takvim üzerinden takip edin</p>
            </div>
          </div>
          <div class="cal-header-controls">
            <div class="cal-nav-group">
              <button type="button" class="btn btn-outline btn-sm" onclick="Ads.shiftCalendarMonth(-1)">
                <i class="ri-arrow-left-s-line"></i> Önceki
              </button>
              <strong class="cal-month-title">${this.monthNames[month]} ${year}</strong>
              <button type="button" class="btn btn-outline btn-sm" onclick="Ads.shiftCalendarMonth(1)">
                Sonraki <i class="ri-arrow-right-s-line"></i>
              </button>
              <button type="button" class="btn btn-primary btn-sm" onclick="Ads.goCalendarToday()">Bugün</button>
            </div>
            <label class="cal-toggle-wrap">
              <span>Görünüm ${this.calendarViewOpen ? 'Açık' : 'Kapalı'}</span>
              <span class="toggle-switch">
                <input type="checkbox" ${this.calendarViewOpen ? 'checked' : ''} onchange="Ads.toggleCalendarView(this)">
                <span class="toggle-slider"></span>
              </span>
            </label>
          </div>
        </div>

        <div class="cal-legend">
          <span class="cal-legend-item"><i class="cal-dot is-appt"></i> Randevular (${monthApptCount} Kişi)</span>
          <span class="cal-legend-item"><i class="cal-dot is-done"></i> İşlem Yapılanlar (${monthDoneCount} Kişi)</span>
          <span class="cal-legend-item"><i class="cal-dot is-planned"></i> Planlanan İşlemler (${monthPlanCount} Kişi)</span>
        </div>

        ${this.calendarViewOpen ? `
          <div class="cal-grid-scroll">
            <div class="cal-grid">
              ${weekDays.map(wd => `<div class="cal-weekday">${wd}</div>`).join('')}
              ${cells.map(cell => {
                const isToday = cell.dateStr === todayStr;
                const events = eventsByDate[cell.dateStr] || [];
                return `
                  <div class="cal-day ${cell.outside ? 'is-outside' : ''} ${isToday ? 'is-today' : ''}">
                    <div class="cal-day-head">
                      <span class="cal-day-num">${cell.day}</span>
                      ${events.length ? `<span class="cal-day-count">${events.length}</span>` : ''}
                    </div>
                    <div class="cal-events">
                      ${events.map(ev => `
                        <button type="button" class="cal-event-chip is-${ev.kind}" title="${App.attr(ev.label)}" onclick="Ads.openCalendarPerson(${ev.person.ad_id}, ${ev.person.id})">
                          <span class="cal-ev-ico">${ev.icon}</span>
                          <span class="cal-ev-txt">${App.escape(ev.label)}</span>
                        </button>
                      `).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : `
          <div class="cal-hidden-note">
            Takvim görünümü gizlendi. Yeniden görmek için yukarıdaki anahtarı açabilirsiniz.
          </div>
        `}
      </div>
    `;
  },

  async openCalendarPerson(adId, personId) {
    try {
      const data = await App.api(`/api/ads/${adId}/people`);
      this.people = data.items || [];
      this.showPersonForm(adId, personId);
    } catch (error) {
      App.notify(error.message || 'Kişi bilgisi açılamadı.', 'error');
    }
  },

  async showOverdueModal() {
    return this.showAlertsModal('overdue');
  },

  async showAlertsModal(filter = 'all', isStartup = false) {
    this.alertFilter = filter || 'all';
    const title = isStartup ? 'Uyarılar ve Hatırlatmalar' : 'Uyarılar ve Hatırlatmalar';
    App.showModal(title, `
      <div class="alerts-modal">
        <div class="page-loader" style="min-height: 180px;">
          <i class="ri-loader-4-line"></i>
          <span>Uyarılar kontrol ediliyor...</span>
        </div>
      </div>
    `, { wide: true });

    try {
      await this.refreshAlerts();
      this.renderAlertsModalBody();
    } catch (error) {
      const body = document.getElementById('modal-body');
      if (body) {
        body.innerHTML = `<div class="alerts-modal"><div class="form-error">${App.escape(error.message || 'Uyarılar yüklenemedi.')}</div></div>`;
      }
    }
  },

  setAlertFilter(filter) {
    this.alertFilter = filter || 'all';
    this.renderAlertsModalBody();
  },

  renderAlertsModalBody() {
    const body = document.getElementById('modal-body');
    if (!body) return;

    const all = this.alerts || [];
    const overdueCnt = all.filter(a => a.category === 'overdue').length;
    const todayCnt = all.filter(a => a.category === 'today').length;

    const filtered = this.alertFilter === 'all'
      ? all
      : all.filter(a => a.category === this.alertFilter);

    const iconFor = a => {
      if (a.category === 'overdue') return 'ri-alarm-warning-line';
      return 'ri-calendar-event-line';
    };

    const tabs = [
      { key: 'all', label: 'Tümü', count: all.length },
      { key: 'overdue', label: 'Tarihi Geçenler', count: overdueCnt, critical: overdueCnt > 0 },
      { key: 'today', label: 'Bugün', count: todayCnt }
    ];

    body.innerHTML = `
      <div class="alerts-modal">
        <div class="alerts-filter-tabs" role="tablist">
          ${tabs.map(t => `
            <button type="button" role="tab" aria-selected="${this.alertFilter === t.key}" class="alerts-filter-tab ${this.alertFilter === t.key ? 'active' : ''} ${t.critical ? 'is-critical' : ''}" onclick="Ads.setAlertFilter('${t.key}')">
              <span>${t.label}</span>
              <b>${t.count}</b>
            </button>
          `).join('')}
        </div>

        ${filtered.length ? `
          <div class="alerts-list">
            ${filtered.map(a => `
              <div class="alert-center-row is-${a.severity}">
                <div class="alert-row-icon is-${a.severity}">
                  <i class="${iconFor(a)}"></i>
                </div>
                <div class="alert-row-info">
                  <div class="alert-row-badges">
                    <strong>${App.escape(a.title)}</strong>
                    <span class="alert-badge is-${a.severity}">${App.escape(a.badge)}</span>
                    ${a.delayText ? `<span class="alert-delay-chip is-${a.severity}">${App.escape(a.delayText)}</span>` : ''}
                  </div>
                  <p>${App.escape(a.subtitle)}</p>
                </div>
                <div class="alert-row-actions">
                  ${a.person ? `
                    <button type="button" class="btn btn-sm btn-overdue-done" onclick="Ads.quickResolveAlert(${a.person.ad_id}, ${a.person.id}, 'İşlem Yapıldı')">
                      <i class="ri-check-line"></i> İşlem Yapıldı
                    </button>
                    <button type="button" class="btn btn-sm btn-overdue-cancel" onclick="Ads.quickResolveAlert(${a.person.ad_id}, ${a.person.id}, 'İptal')">
                      <i class="ri-close-line"></i> İptal
                    </button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="Ads.editAlertPerson(${a.person.ad_id}, ${a.person.id})">
                      <i class="ri-pencil-line"></i> Düzenle
                    </button>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="ad-v2-empty" style="border:none; padding:34px 16px;">
            <div class="ad-v2-empty-icon" style="background: rgba(16, 185, 129, 0.14); color: #059669;"><i class="ri-checkbox-circle-line"></i></div>
            <h3>Harika! Unutulan veya bekleyen bir işlem bulunmuyor.</h3>
            <p>${this.alertFilter === 'all' ? 'Tüm randevu, işlem ve reklam bilgileri güncel görünüyor.' : 'Bu kategoride aktif bir uyarı yok.'}</p>
          </div>
        `}

        <div class="modal-footer" style="margin-top: 6px; padding-top: 14px; border-top: 1px solid rgba(15, 23, 42, 0.08);">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Kapat</button>
        </div>
      </div>
    `;
  },

  async quickResolveAlert(adId, personId, status) {
    try {
      await App.api(`/api/ads/${adId}/people/${personId}`, {
        method: 'PUT',
        body: JSON.stringify({ statusOnly: true, status })
      });
      App.notify(`Durum "${status}" olarak güncellendi.`, 'success');
      await this.refreshAlerts();
      this.renderAlertsModalBody();
      if (App.currentPage === 'ads') {
        await this.render();
      }
    } catch (error) {
      App.notify(error.message || 'Güncellenemedi.', 'error');
    }
  },

  async quickResolveOverdue(adId, personId, status) {
    return this.quickResolveAlert(adId, personId, status);
  },

  async editAlertPerson(adId, personId) {
    try {
      const data = await App.api(`/api/ads/${adId}/people`);
      this.people = data.items || [];
      this.showPersonForm(adId, personId);
    } catch (error) {
      App.notify(error.message || 'Kişi bilgisi açılamadı.', 'error');
    }
  },

  async editAlertAd(adId) {
    try {
      if (!this.items.length) {
        const data = await App.api('/api/ads');
        this.items = data.items || [];
      }
      this.showForm(adId);
    } catch (error) {
      App.notify(error.message || 'Reklam açılamadı.', 'error');
    }
  },

  showForm(id = null, defaultType = 'Form') {
    const item = id ? this.items.find(row => row.id === id) || {} : {};
    const adType = id ? (item.ad_type || 'Form') : defaultType;
    const isOrganic = adType === 'Reklam Dışı';
    const status = item.status || 'Aktif';
    const today = this.localToday();

    App.showModal(id ? 'Reklamı Düzenle' : (isOrganic ? 'Reklam Dışı Kaynak Ekle' : 'Yeni Reklam Ekle'), `
      <form id="ad-form" class="form-grid ad-modal-form">
        <div class="form-group form-full">
          <label>Reklam Adı *</label>
          <input name="name" required maxlength="180" value="${App.attr(item.name || '')}" placeholder="Örn: Burun Estetiği Form">
        </div>
        <div class="form-group">
          <label>Reklam Modeli</label>
          <select name="adType" id="ad-form-type">
            ${this.adTypes.map(t => `<option value="${App.attr(t.key)}" ${adType === t.key ? 'selected' : ''}>${App.escape(t.label)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Durum</label>
          <select name="status" id="ad-form-status" ${isOrganic ? 'disabled' : ''}>
            <option value="Aktif" ${status === 'Aktif' ? 'selected' : ''}>Aktif</option>
            <option value="Durduruldu" ${status === 'Durduruldu' ? 'selected' : ''}>Durduruldu</option>
          </select>
        </div>
        <div class="form-group">
          <label>Günlük Bütçe (₺)</label>
          <input name="dailyBudget" id="ad-form-budget" type="number" min="0" step="0.01" value="${App.attr(isOrganic ? 0 : (item.daily_budget ?? 0))}" ${isOrganic ? 'disabled' : ''}>
        </div>
        <div class="form-group">
          <label>Başlangıç Tarihi</label>
          <input name="startDate" id="ad-form-start" type="date" value="${App.attr(item.start_date || (isOrganic ? '' : today))}">
        </div>
        <div class="form-group">
          <label>Bitiş / Durdurma Tarihi</label>
          <input name="endDate" id="ad-form-end" type="date" value="${App.attr(item.end_date || '')}" ${isOrganic ? 'disabled' : ''}>
        </div>
        <div class="form-group">
          <label>Tahmini Harcama</label>
          <div id="ad-form-spend-preview" class="ad-spend-preview">-</div>
        </div>
        <div class="form-group form-full">
          <label>Not</label>
          <textarea name="notes" rows="2" maxlength="2000" placeholder="Kampanya ile ilgili kısa not...">${App.escape(item.notes || '')}</textarea>
        </div>
        <div class="modal-footer form-full">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Vazgeç</button>
          <button class="btn btn-primary" type="submit"><i class="ri-save-line"></i> Kaydet</button>
        </div>
      </form>
    `, { wide: true });

    const adForm = document.getElementById('ad-form');
    const nameInput = adForm.querySelector('input[name="name"]');
    const typeSelect = document.getElementById('ad-form-type');
    const budgetInput = document.getElementById('ad-form-budget');
    const statusSelect = document.getElementById('ad-form-status');
    const startInput = document.getElementById('ad-form-start');
    const endInput = document.getElementById('ad-form-end');
    const previewEl = document.getElementById('ad-form-spend-preview');
    let userPickedType = Boolean(id);

    const updateSpendPreview = () => {
      if (typeSelect.value === 'Reklam Dışı') {
        previewEl.textContent = 'Reklam Dışı (0 TL)';
        return;
      }
      const daily = Number(budgetInput.value || 0);
      const endVal = statusSelect.value === 'Durduruldu' ? (endInput.value || today) : (endInput.value || null);
      const days = this.calcDaysPreview(startInput.value, endVal);
      previewEl.textContent = `${days} gün × ${App.formatCurrency(daily)} = ${App.formatCurrency(days * daily)}`;
    };

    const syncOrganicState = () => {
      const organic = typeSelect.value === 'Reklam Dışı';
      budgetInput.disabled = organic;
      statusSelect.disabled = organic;
      endInput.disabled = organic;
      if (organic) {
        budgetInput.value = 0;
        endInput.value = '';
      }
      updateSpendPreview();
    };

    typeSelect.addEventListener('change', () => {
      userPickedType = true;
      syncOrganicState();
    });
    if (nameInput && !id) {
      nameInput.addEventListener('input', () => {
        if (userPickedType) return;
        const val = nameInput.value.toLocaleLowerCase('tr-TR');
        let detected = null;
        if (/whatsapp|\bwp\b/i.test(val)) detected = 'Wp';
        else if (/reklam dışı|organik|referans/i.test(val)) detected = 'Reklam Dışı';
        else if (/\bform\b/i.test(val)) detected = 'Form';
        if (detected && typeSelect.value !== detected) {
          typeSelect.value = detected;
          syncOrganicState();
        }
      });
    }
    [budgetInput, statusSelect, startInput, endInput].forEach(el => el.addEventListener('input', updateSpendPreview));
    updateSpendPreview();

    document.getElementById('ad-form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      try {
        const payload = App.formToObject(form);
        await App.api(id ? `/api/ads/${id}` : '/api/ads', {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(payload)
        });
        App.closeModal();
        App.notify(id ? 'Reklam güncellendi.' : 'Reklam eklendi.', 'success');
        await this.render();
      } catch (error) {
        App.notify(error.message || 'Reklam kaydedilemedi.', 'error');
      } finally {
        submitBtn.disabled = false;
      }
    });
  },

  showPersonForm(adId, personId = null) {
    const ad = this.items.find(a => Number(a.id) === Number(adId))
      || (Number(this.selectedAd?.id) === Number(adId) ? this.selectedAd : null);
    const isOrganic = ad?.ad_type === 'Reklam Dışı';
    const person = personId ? this.people.find(row => row.id === personId) || {} : {};
    const currentStatus = this.personStatuses.includes(person.status) ? person.status : 'Randevu';
    const today = this.localToday();
    const allProcs = this.getAllProcedures();
    const existingProc = String(person.procedure || '').trim();
    const isCustomProc = Boolean(existingProc) && !allProcs.includes(existingProc);

    App.showModal(personId ? 'Kişiyi Düzenle' : 'Kişi Ekle', `
      <form id="ad-person-form" class="form-grid ad-modal-form">
        <div class="form-group">
          <label>Ad Soyad *</label>
          <input name="fullName" required maxlength="150" value="${App.attr(person.full_name || '')}" placeholder="Kişinin adı soyadı">
        </div>
        <div class="form-group">
          <label>Telefon</label>
          <input name="phone" maxlength="50" value="${App.attr(person.phone || '')}" placeholder="05XX XXX XX XX">
        </div>
        ${isOrganic ? `
          <div class="form-group form-full organic-procedure-box">
            <label for="ad-person-proc-select"><i class="ri-service-line"></i> Yaptıracağı İşlem *</label>
            <select name="procedureSelect" id="ad-person-proc-select" required>
              <option value="">-- Yaptıracağı işlemi seçiniz --</option>
              ${this.renderProcedureOptgroups(isCustomProc ? '' : existingProc)}
              <option value="__custom__" ${isCustomProc ? 'selected' : ''}>Diğer (Elle Yaz)...</option>
            </select>
            <div id="ad-person-proc-custom-wrap" class="organic-proc-custom-wrap ${isCustomProc ? '' : 'hidden'}">
              <input name="procedureCustom" id="ad-person-proc-custom" maxlength="150" value="${App.attr(isCustomProc ? existingProc : '')}" placeholder="İşlem adını yazınız" ${isCustomProc ? 'required' : ''}>
            </div>
          </div>
        ` : `
          <div class="form-group">
            <label>İşlem</label>
            <input name="procedure" list="clinic-procedure-presets" maxlength="150" value="${App.attr(existingProc)}" placeholder="Örn: Burun Estetiği / Botoks">
            <datalist id="clinic-procedure-presets">
              ${allProcs.map(p => `<option value="${App.attr(p)}">`).join('')}
            </datalist>
          </div>
        `}
        <div class="form-group">
          <label>Durum</label>
          <select name="status">
            ${this.personStatuses.map(st => `<option value="${App.attr(st)}" ${currentStatus === st ? 'selected' : ''}>${App.escape(st)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Randevu Tarihi</label>
          <input name="contactDate" type="date" value="${App.attr(person.contact_date || today)}">
        </div>
        <div class="form-group">
          <label>İşlem / Ameliyat Tarihi (Varsa)</label>
          <input name="procedureDate" type="date" value="${App.attr(person.procedure_date || '')}">
        </div>
        <div class="form-group form-full">
          <label>Not</label>
          <textarea name="notes" rows="2" maxlength="1000" placeholder="Görüşme veya randevu notu...">${App.escape(person.notes || '')}</textarea>
        </div>
        <div class="modal-footer form-full">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Vazgeç</button>
          <button class="btn btn-primary" type="submit"><i class="ri-save-line"></i> Kaydet</button>
        </div>
      </form>
    `, { wide: true });

    if (isOrganic) {
      const procSelect = document.getElementById('ad-person-proc-select');
      const customWrap = document.getElementById('ad-person-proc-custom-wrap');
      const customInput = document.getElementById('ad-person-proc-custom');
      procSelect?.addEventListener('change', () => {
        const showCustom = procSelect.value === '__custom__';
        customWrap?.classList.toggle('hidden', !showCustom);
        if (customInput) {
          customInput.required = showCustom;
          if (showCustom) customInput.focus();
          else customInput.value = '';
        }
      });
    }

    document.getElementById('ad-person-form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      try {
        const payload = App.formToObject(form);
        if (isOrganic) {
          payload.procedure = payload.procedureSelect === '__custom__'
            ? String(payload.procedureCustom || '').trim()
            : String(payload.procedureSelect || '').trim();
          delete payload.procedureSelect;
          delete payload.procedureCustom;
        }
        const url = personId ? `/api/ads/${adId}/people/${personId}` : `/api/ads/${adId}/people`;
        await App.api(url, {
          method: personId ? 'PUT' : 'POST',
          body: JSON.stringify(payload)
        });
        App.closeModal();
        App.notify(personId ? 'Kişi güncellendi.' : 'Kişi eklendi.', 'success');
        await this.render();
      } catch (error) {
        App.notify(error.message || 'Kişi kaydedilemedi.', 'error');
      } finally {
        submitBtn.disabled = false;
      }
    });
  },

  async updatePersonStatus(adId, personId, status) {
    try {
      await App.api(`/api/ads/${adId}/people/${personId}`, {
        method: 'PUT',
        body: JSON.stringify({ statusOnly: true, status })
      });
      App.notify(`Durum "${status}" olarak güncellendi.`, 'success');
      await this.render();
    } catch (error) {
      App.notify(error.message || 'Durum güncellenemedi.', 'error');
    }
  },

  async toggleAdStatus(id) {
    const item = this.items.find(row => row.id === id);
    if (!item) return;
    const nextStatus = item.status === 'Aktif' ? 'Durduruldu' : 'Aktif';
    try {
      await App.api(`/api/ads/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ statusOnly: true, status: nextStatus })
      });
      App.notify(`Reklam durumu "${nextStatus}" oldu.`, 'success');
      await this.render();
    } catch (error) {
      App.notify(error.message || 'Durum güncellenemedi.', 'error');
    }
  },

  async removePerson(adId, personId) {
    if (!App.confirm('Bu kişiyi silmek istediğinize emin misiniz?')) return;
    try {
      await App.api(`/api/ads/${adId}/people/${personId}`, { method: 'DELETE' });
      App.notify('Kişi silindi.', 'success');
      await this.render();
    } catch (error) {
      App.notify(error.message || 'Kişi silinemedi.', 'error');
    }
  },

  async remove(id) {
    if (!App.confirm('Bu reklamı silmek istediğinize emin misiniz?')) return;
    try {
      await App.api(`/api/ads/${id}`, { method: 'DELETE' });
      this.expandedCostIds = this.expandedCostIds.filter(x => x !== id);
      if (this.selectedAdId === id) {
        this.selectedAdId = null;
        this.view = 'list';
      }
      App.notify('Reklam silindi.', 'success');
      await this.render();
    } catch (error) {
      App.notify(error.message || 'Reklam silinemedi.', 'error');
    }
  }
};
