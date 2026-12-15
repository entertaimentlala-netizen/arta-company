'use strict';
/* ARTA COMPANY — Workspace frontend (vanilla JS, cookie session, same origin). */

var MANAGER_ROLES = ['ceo', 'supervisor', 'gl', 'leader'];
var ROLE_LABEL = {
  ceo: 'CEO', supervisor: 'Supervisor', gl: 'Group Leader',
  leader: 'Leader', karyawan: 'Karyawan'
};
var STATUS_LABEL = { baru: 'Baru', dikerjakan: 'Dikerjakan', selesai: 'Selesai' };
var STATUS_LIST = ['baru', 'dikerjakan', 'selesai'];

var state = {
  me: null, users: [], companies: [], tasks: [], reports: [], activity: [],
  stats: null, view: 'chat', taskFilter: 'semua',
  karyawanSearch: '', karyawanDivisi: 'semua', resetUserId: null,
  chats: [], chatEmployeeId: null, chatMessages: [], chatLoading: false
};
var chatPollTimer = null;

/* ---------------- helpers ---------------- */
function $(sel, root) { return (root || document).querySelector(sel); }
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function initials(name) {
  var parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
function roleLabel(role) { return ROLE_LABEL[role] || role || '-'; }
function isManager() { return state.me && MANAGER_ROLES.indexOf(state.me.role) !== -1; }
function userById(id) {
  for (var i = 0; i < state.users.length; i++) if (String(state.users[i].id) === String(id)) return state.users[i];
  return null;
}
function companyById(id) {
  for (var i = 0; i < state.companies.length; i++) if (String(state.companies[i].id) === String(id)) return state.companies[i];
  return null;
}
function taskById(id) {
  for (var i = 0; i < state.tasks.length; i++) if (String(state.tasks[i].id) === String(id)) return state.tasks[i];
  return null;
}
function userName(id) {
  if (state.me && String(state.me.id) === String(id)) return state.me.name || state.me.username;
  var u = userById(id);
  return u ? (u.name || u.username) : 'Pengguna #' + id;
}
function parseDate(v) {
  if (!v) return null;
  // Waktu dari server: 'YYYY-MM-DD HH:MM:SS' dalam UTC.
  var m = String(v).match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/);
  if (m) return new Date(m[1] + 'T' + m[2] + 'Z');
  var d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}
function fmtClock(v) {
  var d = parseDate(v);
  if (!d) return '';
  try {
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(/\./g, ':');
  } catch (e) { return ''; }
}
function relTime(v) {
  var d = parseDate(v);
  if (!d) return '-';
  var diff = Date.now() - d.getTime();
  if (diff < 45 * 1000) return 'baru saja';
  var menit = Math.floor(diff / 60000);
  if (menit < 60) return menit + ' menit lalu';
  var jam = Math.floor(menit / 60);
  if (jam < 24) return jam + ' jam lalu';
  var hari = Math.floor(jam / 24);
  if (hari === 1) return 'kemarin';
  if (hari < 7) return hari + ' hari lalu';
  var minggu = Math.floor(hari / 7);
  if (hari < 30) return minggu + ' minggu lalu';
  var bulan = Math.floor(hari / 30);
  if (hari < 365) return bulan + ' bulan lalu';
  return Math.floor(hari / 365) + ' tahun lalu';
}
function fmtDate(v) {
  var d = parseDate(v);
  if (!d) return '-';
  try {
    return d.toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }).replace(/\./g, ':');
  } catch (e) { return d.toLocaleString(); }
}
function greeting() {
  var h = new Date().getHours();
  if (h < 4) return 'Selamat malam';
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
}
function platformsOf(u) {
  if (!u) return [];
  if (Array.isArray(u.platforms)) return u.platforms.filter(Boolean);
  if (typeof u.platforms === 'string' && u.platforms.trim()) {
    try { var p = JSON.parse(u.platforms); if (Array.isArray(p)) return p.filter(Boolean); } catch (e) { /* plain string */ }
    return u.platforms.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  }
  return [];
}
function platformBadges(u) {
  return platformsOf(u).map(function (p) {
    return '<span class="badge badge-platform">' + esc(p) + '</span>';
  }).join('');
}
function statusBadge(status) {
  return '<span class="badge badge-status-' + esc(status) + '">' +
    esc(STATUS_LABEL[status] || status) + '</span>';
}
function avatarHtml(u, sizeClass) {
  var name = u ? (u.name || u.username) : '?';
  var dot = u ? '<span class="online-dot' + (u.online ? ' on' : '') + '"></span>' : '';
  return '<span class="avatar ' + (sizeClass || '') + '" aria-hidden="true">' +
    esc(initials(name)) + dot + '</span>';
}
function presenceText(u) {
  if (u && u.online) return 'Online sekarang';
  if (u && u.last_active_at) return 'Aktif ' + relTime(u.last_active_at);
  return 'Belum pernah aktif';
}
function taskCountsFor(userId) {
  var c = { baru: 0, dikerjakan: 0, selesai: 0, total: 0 };
  state.tasks.forEach(function (t) {
    if (String(t.assignee_id) === String(userId)) {
      c.total++;
      if (c[t.status] != null) c[t.status]++;
    }
  });
  return c;
}
var toastTimer = null;
function toast(msg, isError) {
  var el = $('#toast');
  el.textContent = msg;
  el.className = 'toast' + (isError ? ' error' : '');
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.hidden = true; }, 3400);
}

/* ---------------- API ---------------- */
function api(path, options) {
  options = options || {};
  var opts = {
    method: options.method || 'GET',
    credentials: 'same-origin',
    headers: { 'Accept': 'application/json' }
  };
  if (options.body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(options.body);
  }
  return fetch(path, opts).then(function (res) {
    return res.text().then(function (text) {
      var data = {};
      if (text) { try { data = JSON.parse(text); } catch (e) { data = {}; } }
      if (res.status === 401 && !options.allow401) {
        showLogin();
        var err = new Error(data.error || 'Sesi berakhir, silakan masuk lagi.');
        err.status = 401;
        throw err;
      }
      if (!res.ok) {
        var e2 = new Error(data.error || ('Terjadi kesalahan (' + res.status + ').'));
        e2.status = res.status;
        throw e2;
      }
      return data;
    });
  });
}

function showLogin() {
  state.me = null;
  $('#app').hidden = true;
  $('#login-screen').hidden = false;
}
function showApp() {
  $('#login-screen').hidden = true;
  $('#app').hidden = false;
}

function loadDashboard() {
  var btn = $('#refresh-btn');
  btn.classList.add('spinning');
  return api('/api/dashboard').then(function (data) {
    state.me = data.me || state.me;
    state.users = data.users || [];
    state.companies = data.companies || [];
    state.tasks = data.tasks || [];
    state.reports = data.reports || [];
    state.activity = data.activity || [];
    state.stats = data.stats || null;
    renderShell();
    renderView();
    loadChats(true);
  }).catch(function (err) {
    if (err.status !== 401) toast(err.message || 'Gagal memuat data.', true);
  }).then(function () { btn.classList.remove('spinning'); });
}

function renderShell() {
  var me = state.me;
  if (!me) return;
  $('#topbar-name').textContent = me.name || me.username;
  $('#topbar-role').textContent = roleLabel(me.role) + (me.jabatan ? ' · ' + me.jabatan : '');
  $('#topbar-avatar').textContent = initials(me.name || me.username);
  var mineBaru = state.tasks.filter(function (t) {
    return String(t.assignee_id) === String(me.id) && t.status !== 'selesai';
  }).length;
  var badge = $('#nav-badge-tugas');
  badge.hidden = mineBaru === 0;
  badge.textContent = mineBaru > 99 ? '99+' : String(mineBaru);
  var unreadChat = state.chats.reduce(function (n, c) { return n + (c.unread || 0); }, 0);
  var chatBadge = $('#nav-badge-chat');
  if (chatBadge) {
    chatBadge.hidden = unreadChat === 0;
    chatBadge.textContent = unreadChat > 99 ? '99+' : String(unreadChat);
  }
  document.querySelectorAll('.nav-item').forEach(function (item) {
    item.classList.toggle('active', item.getAttribute('data-view') === state.view);
  });
}

function setView(view) {
  state.view = view;
  if (view !== 'chat') state.chatEmployeeId = null;
  renderShell();
  renderView();
  window.scrollTo(0, 0);
  if (view === 'chat') loadChats(true);
}
function renderView() {
  var el = $('#view');
  if (!state.me) { el.innerHTML = ''; return; }
  if (state.view === 'chat') el.innerHTML = viewChat();
  else if (state.view === 'pantau') el.innerHTML = viewPantau();
  else if (state.view === 'tugas') el.innerHTML = viewTugas();
  else if (state.view === 'laporan') el.innerHTML = viewLaporan();
  else if (state.view === 'karyawan') el.innerHTML = viewKaryawan();
  else if (state.view === 'aktivitas') el.innerHTML = viewAktivitas();
  else if (state.view === 'akun') el.innerHTML = viewAkun();
}
function pageHead(title, sub) {
  return '<div class="page-head"><h2>' + esc(title) + '</h2>' +
    (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
}
function emptyState(title, sub) {
  return '<div class="empty"><strong>' + esc(title) + '</strong>' + esc(sub || '') + '</div>';
}

/* ---------------- Chat ----------------
   CEO ketuk nama karyawan -> ruang chat. Karyawan membalas di thread
   yang sama saat mengecek kantor; halaman ini polling tiap 5 detik
   supaya balasan muncul sendiri tanpa refresh manual. */
function isChatManager() {
  return state.me && (state.me.role === 'ceo' || state.me.role === 'supervisor');
}
function chatTitle(chat) {
  // Untuk karyawan, thread-nya sendiri adalah chat dengan CEO/Supervisor.
  if (!isChatManager()) return 'CEO Falah';
  return chat.employee.name || chat.employee.username;
}
function loadChats(silent) {
  if (!state.me) return Promise.resolve();
  return api('/api/chats').then(function (data) {
    state.chats = data.chats || [];
    renderShell();
    if (state.view === 'chat' && !state.chatEmployeeId) renderView();
  }).catch(function (err) {
    if (!silent && err.status !== 401) toast(err.message || 'Gagal memuat chat.', true);
  });
}
function loadChatMessages(employeeId, silent) {
  return api('/api/chats/' + encodeURIComponent(employeeId) + '/messages')
    .then(function (data) {
      if (String(state.chatEmployeeId) !== String(employeeId)) return;
      var before = state.chatMessages.length;
      state.chatMessages = data.messages || [];
      // Segarkan daftar (unread thread ini jadi 0) tanpa mengganggu ketikan.
      var chat = state.chats.filter(function (c) {
        return String(c.employee.id) === String(employeeId);
      })[0];
      if (chat) {
        chat.unread = 0;
        chat.last_message = state.chatMessages[state.chatMessages.length - 1] || null;
        if (data.employee) chat.employee = data.employee;
      }
      renderShell();
      var box = $('#chat-messages');
      if (box) {
        var nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 160;
        box.innerHTML = chatMessagesHtml();
        if (nearBottom || state.chatMessages.length !== before) box.scrollTop = box.scrollHeight;
      }
      var presence = $('#chat-presence');
      if (presence && chat) presence.textContent = presenceText(chat.employee);
    }).catch(function (err) {
      if (!silent && err.status !== 401) toast(err.message || 'Gagal memuat pesan.', true);
    });
}
function openChat(employeeId) {
  state.chatEmployeeId = employeeId;
  state.chatMessages = [];
  renderView();
  loadChatMessages(employeeId);
  setTimeout(function () {
    var input = $('#chat-input');
    if (input) input.focus();
  }, 60);
}
function closeChat() {
  state.chatEmployeeId = null;
  state.chatMessages = [];
  renderView();
  loadChats(true);
}
function chatMessagesHtml() {
  if (!state.chatMessages.length) {
    var chat = state.chats.filter(function (c) {
      return String(c.employee.id) === String(state.chatEmployeeId);
    })[0];
    var name = chat ? chatTitle(chat) : 'karyawan ini';
    return '<div class="chat-empty">Belum ada pesan.<br>Ketik perintah untuk ' +
      esc(name) + ' di bawah, lalu kirim.</div>';
  }
  return state.chatMessages.map(function (m) {
    var mine = String(m.sender_id) === String(state.me.id);
    return '<div class="bubble-row' + (mine ? ' mine' : '') + '">' +
      '<div class="bubble"><div class="bubble-body">' + esc(m.body) + '</div>' +
      '<div class="bubble-time">' + esc(fmtClock(m.created_at)) +
      (mine ? (m.read_at ? ' · dibaca' : ' · terkirim') : '') + '</div></div></div>';
  }).join('');
}
function viewChat() {
  if (state.chatEmployeeId) {
    var chat = state.chats.filter(function (c) {
      return String(c.employee.id) === String(state.chatEmployeeId);
    })[0];
    var emp = chat ? chat.employee : userById(state.chatEmployeeId);
    var title = chat ? chatTitle(chat) : (emp ? emp.name : 'Chat');
    return '<section class="chat-thread">' +
      '<div class="chat-head">' +
      '<button type="button" class="icon-btn" data-chat-back aria-label="Kembali ke daftar chat">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>' +
      avatarHtml(emp, 'avatar-sm') +
      '<div class="who grow"><strong class="ellipsis">' + esc(title) + '</strong>' +
      '<small id="chat-presence">' + esc(emp ? presenceText(emp) : '') + '</small></div></div>' +
      '<div class="chat-messages" id="chat-messages">' + chatMessagesHtml() + '</div>' +
      '<form id="chat-form" class="chat-form">' +
      '<textarea id="chat-input" rows="1" maxlength="4000" ' +
      'placeholder="Ketik pesan untuk ' + esc(title) + '…" aria-label="Ketik pesan"></textarea>' +
      '<button type="submit" class="btn btn-gold chat-send" aria-label="Kirim pesan">' +
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg>' +
      '</button></form>' +
      '<p class="chat-note">Balasan muncul saat ' + esc(title) +
      ' mengecek kantor. Halaman ini memperbarui sendiri.</p></section>';
  }
  var html = pageHead('Chat', isChatManager()
    ? 'Ketuk nama karyawan untuk memberi perintah dan ngobrol langsung.'
    : 'Ketuk untuk membaca dan membalas pesan CEO.');
  if (!state.chats.length) {
    return html + emptyState('Memuat daftar chat…', 'Sebentar ya.');
  }
  html += '<div class="chat-list">' + state.chats.map(function (c) {
    var last = c.last_message;
    var preview = last
      ? ((String(last.sender_id) === String(state.me.id) ? 'Anda: ' : '') + last.body)
      : 'Belum ada pesan — ketuk untuk mulai';
    return '<button type="button" class="chat-row" data-chat-open="' + esc(c.employee.id) + '">' +
      avatarHtml(c.employee, 'avatar-lg') +
      '<span class="who grow"><strong class="ellipsis">' + esc(chatTitle(c)) + '</strong>' +
      '<small class="ellipsis">' + esc(preview) + '</small>' +
      '<small class="chat-presence-line">' + esc(presenceText(c.employee)) + '</small></span>' +
      '<span class="chat-row-side">' +
      (last ? '<time>' + esc(relTime(last.created_at)) + '</time>' : '') +
      (c.unread ? '<span class="unread-badge">' + (c.unread > 99 ? '99+' : c.unread) + '</span>' : '') +
      '</span></button>';
  }).join('') + '</div>';
  return html;
}
function handleChatSend(e) {
  e.preventDefault();
  var input = $('#chat-input');
  var text = input.value.trim();
  if (!text || !state.chatEmployeeId) return;
  var employeeId = state.chatEmployeeId;
  input.value = '';
  input.style.height = 'auto';
  api('/api/chats/' + encodeURIComponent(employeeId) + '/messages', {
    method: 'POST', body: { body: text }
  }).then(function () {
    return loadChatMessages(employeeId, true);
  }).then(function () {
    var box = $('#chat-messages');
    if (box) box.scrollTop = box.scrollHeight;
    loadChats(true);
  }).catch(function (err) {
    input.value = text;
    if (err.status !== 401) toast(err.message || 'Pesan gagal terkirim.', true);
  });
}
function startChatPolling() {
  if (chatPollTimer) return;
  chatPollTimer = setInterval(function () {
    if (!state.me || state.view !== 'chat' || document.hidden) return;
    if (state.chatEmployeeId) loadChatMessages(state.chatEmployeeId, true);
    else loadChats(true);
  }, 5000);
}

/* ---------------- Pantau ---------------- */
function progressRows(rows, labelKey) {
  if (!rows || !rows.length) return emptyState('Belum ada data tugas', 'Progress akan muncul setelah ada tugas.');
  return '<div class="card">' + rows.map(function (r) {
    var total = r.total || 0;
    function pct(n) { return total ? (n / total * 100) : 0; }
    var pctSelesai = total ? Math.round(r.selesai / total * 100) : 0;
    return '<div class="progress-row">' +
      '<div class="progress-meta"><strong>' + esc(r[labelKey] || '-') + '</strong>' +
      '<span>' + r.selesai + '/' + total + ' selesai · ' + pctSelesai + '%</span></div>' +
      '<div class="bar" role="img" aria-label="' + esc(r[labelKey] || '') + ': ' +
        r.baru + ' baru, ' + r.dikerjakan + ' dikerjakan, ' + r.selesai + ' selesai">' +
      '<i class="seg-selesai" style="width:' + pct(r.selesai) + '%"></i>' +
      '<i class="seg-dikerjakan" style="width:' + pct(r.dikerjakan) + '%"></i>' +
      '<i class="seg-baru" style="width:' + pct(r.baru) + '%"></i></div></div>';
  }).join('') +
  '<div class="legend"><span><i class="dot-baru"></i>Baru</span>' +
  '<span><i class="dot-dikerjakan"></i>Dikerjakan</span>' +
  '<span><i class="dot-selesai"></i>Selesai</span></div></div>';
}
function activityItem(a) {
  var u = userById(a.user_id);
  var name = (state.me && String(state.me.id) === String(a.user_id))
    ? (state.me.name || state.me.username) : (u ? (u.name || u.username) : userName(a.user_id));
  return '<div class="feed-item"><span class="feed-dot" aria-hidden="true"></span>' +
    '<div class="feed-body"><strong>' + esc(name) + '</strong> ' + esc(a.action || '') +
    (a.detail ? '<div class="muted small">' + esc(a.detail) + '</div>' : '') + '</div>' +
    '<time title="' + esc(fmtDate(a.created_at)) + '">' + esc(relTime(a.created_at)) + '</time></div>';
}
function reportCard(r) {
  var author = userById(r.user_id) ||
    (state.me && String(state.me.id) === String(r.user_id) ? state.me : null);
  var task = r.task_id ? taskById(r.task_id) : null;
  return '<article class="card report-card">' +
    '<div class="report-head">' + avatarHtml(author, 'avatar-sm') +
    '<div class="who"><strong>' + esc(author ? (author.name || author.username) : userName(r.user_id)) + '</strong>' +
    '<small>' + esc(relTime(r.created_at)) + ' · ' + esc(fmtDate(r.created_at)) + '</small></div></div>' +
    '<h3>' + esc(r.title) + '</h3>' +
    (r.body ? '<p class="report-body">' + esc(r.body) + '</p>' : '') +
    (task ? '<div class="task-meta"><span>Tugas terkait: <b>' + esc(task.title) + '</b></span>' +
      statusBadge(task.status) + '</div>' : '') +
    '</article>';
}

function viewPantau() {
  var me = state.me;
  var s = state.stats || {};
  var t = s.tasks || { baru: 0, dikerjakan: 0, selesai: 0, total: 0 };
  var myCompany = me.company_id ? companyById(me.company_id) : null;
  var badges = '<span class="badge badge-role">' + esc(roleLabel(me.role)) + '</span>' +
    (me.divisi ? '<span class="badge badge-divisi">' + esc(me.divisi) + '</span>' : '') +
    (myCompany ? '<span class="badge badge-company">' + esc(myCompany.name) + '</span>' : '') +
    platformBadges(me);

  var people = state.users.slice().sort(function (a, b) {
    if (!!b.online !== !!a.online) return b.online ? 1 : -1;
    var da = parseDate(a.last_active_at), db = parseDate(b.last_active_at);
    return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
  });

  var html = '<section class="hero">' +
    '<h2>' + esc(greeting()) + ', ' + esc((me.name || me.username || '').split(' ')[0]) + ' 👋</h2>' +
    '<p class="hero-sub">Ringkasan aktivitas dan tugas yang bisa Anda pantau hari ini.</p>' +
    '<div class="hero-profile">' + avatarHtml(me, 'avatar-lg') +
    '<div class="who"><strong>' + esc(me.name || me.username) + '</strong>' +
    '<small>' + esc([me.jabatan, me.code ? 'Kode ' + me.code : null, '@' + me.username]
      .filter(Boolean).join(' · ')) + '</small></div></div>' +
    '<div class="badges">' + badges + '</div></section>';

  html += '<section class="stats" aria-label="Statistik">' +
    statCard('stat-gold', s.online != null ? s.online : people.filter(function (u) { return u.online; }).length,
      'Karyawan online', 'dari ' + (s.users_total != null ? s.users_total : state.users.length) + ' karyawan') +
    statCard('stat-amber', t.baru, 'Tugas baru', 'menunggu dikerjakan') +
    statCard('stat-blue', t.dikerjakan, 'Sedang dikerjakan', 'tugas berjalan') +
    statCard('stat-green', t.selesai, 'Tugas selesai', 'dari ' + t.total + ' total tugas') +
    statCard('stat-violet', s.reports_total != null ? s.reports_total : state.reports.length,
      'Total laporan', 'laporan terkirim') +
    '</section>';

  html += '<section class="section"><div class="section-head"><h3>Progress per Divisi</h3></div>' +
    progressRows(s.per_divisi, 'divisi') + '</section>';
  html += '<section class="section"><div class="section-head"><h3>Progress per Perusahaan</h3></div>' +
    progressRows(s.per_perusahaan, 'name') + '</section>';

  html += '<section class="section"><div class="section-head"><h3>Karyawan</h3>' +
    '<small>' + people.filter(function (u) { return u.online; }).length + ' online</small></div>';
  if (!people.length) html += emptyState('Belum ada karyawan', 'Data karyawan akan muncul di sini.');
  else {
    html += '<div class="card">' + people.slice(0, 12).map(function (u) {
      return '<div class="person-row">' + avatarHtml(u) +
        '<div class="who"><strong class="ellipsis">' + esc(u.name || u.username) + '</strong>' +
        '<small class="ellipsis">' + esc([u.jabatan, u.divisi].filter(Boolean).join(' · ') || roleLabel(u.role)) +
        '</small></div>' +
        '<span class="presence ' + (u.online ? 'on' : 'off') + '">' + esc(presenceText(u)) + '</span></div>';
    }).join('') + '</div>';
  }
  html += '</section>';

  html += '<section class="section"><div class="section-head"><h3>Aktivitas Terbaru</h3>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-goto="aktivitas">Lihat semua</button></div>';
  html += state.activity.length
    ? '<div class="card">' + state.activity.slice(0, 8).map(activityItem).join('') + '</div>'
    : emptyState('Belum ada aktivitas', 'Aktivitas tim akan tercatat di sini.');
  html += '</section>';

  html += '<section class="section"><div class="section-head"><h3>Laporan Terbaru</h3>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-goto="laporan">Lihat semua</button></div>';
  html += state.reports.length
    ? state.reports.slice(0, 3).map(reportCard).join('')
    : emptyState('Belum ada laporan', 'Laporan terbaru akan muncul di sini.');
  html += '</section>';
  return html;
}
function statCard(cls, num, label, sub) {
  return '<div class="stat ' + cls + '"><div class="stat-num">' + esc(num == null ? 0 : num) + '</div>' +
    '<div class="stat-label">' + esc(label) + '</div>' +
    (sub ? '<div class="stat-sub">' + esc(sub) + '</div>' : '') + '</div>';
}

/* ---------------- Tugas ---------------- */
function taskCard(t) {
  var assignee = userById(t.assignee_id);
  var company = t.company_id ? companyById(t.company_id) : null;
  var canChange = state.me &&
    (String(t.assignee_id) === String(state.me.id) || isManager());
  var actions = '';
  if (canChange) {
    actions = '<div class="task-actions"><span class="actions-label">Ubah status</span>' +
      STATUS_LIST.filter(function (st) { return st !== t.status; }).map(function (st) {
        var label = st === 'dikerjakan' && t.status === 'selesai' ? 'Buka lagi' :
          st === 'dikerjakan' ? 'Mulai kerjakan' :
          st === 'selesai' ? 'Tandai selesai' : 'Kembalikan ke baru';
        return '<button type="button" class="btn btn-sm btn-status-' + st + '" ' +
          'data-task-status="' + esc(t.id) + '" data-status="' + st + '">' + label + '</button>';
      }).join('') + '</div>';
  }
  return '<article class="card task-card">' +
    '<div class="row-between wrap"><h3 class="grow">' + esc(t.title) + '</h3>' + statusBadge(t.status) + '</div>' +
    (t.description ? '<p class="task-desc">' + esc(t.description) + '</p>' : '') +
    '<div class="task-meta">' +
    (company ? '<span>🏢 <b>' + esc(company.name) + '</b></span>' : '') +
    '<span>Penanggung jawab: <b>' + esc(userName(t.assignee_id)) + '</b>' +
      (assignee && assignee.divisi ? ' (' + esc(assignee.divisi) + ')' : '') + '</span>' +
    '<span>Dari: <b>' + esc(userName(t.assigner_id)) + '</b></span>' +
    '<span title="' + esc(fmtDate(t.created_at)) + '">Dibuat ' + esc(relTime(t.created_at)) + '</span>' +
    (t.updated_at && t.updated_at !== t.created_at
      ? '<span title="' + esc(fmtDate(t.updated_at)) + '">Diperbarui ' + esc(relTime(t.updated_at)) + '</span>' : '') +
    '</div>' + actions + '</article>';
}

function viewTugas() {
  var me = state.me;
  var filters = [
    ['semua', 'Semua'], ['saya', 'Tugas saya'],
    ['baru', 'Baru'], ['dikerjakan', 'Dikerjakan'], ['selesai', 'Selesai']
  ];
  function countFor(f) {
    return state.tasks.filter(function (t) {
      if (f === 'semua') return true;
      if (f === 'saya') return String(t.assignee_id) === String(me.id);
      return t.status === f;
    }).length;
  }
  var list = state.tasks.filter(function (t) {
    if (state.taskFilter === 'semua') return true;
    if (state.taskFilter === 'saya') return String(t.assignee_id) === String(me.id);
    return t.status === state.taskFilter;
  });

  var html = pageHead('Tugas', 'Tugas yang dapat Anda lihat sesuai peran Anda.');
  html += '<div class="chips" role="tablist" aria-label="Filter tugas">' + filters.map(function (f) {
    return '<button type="button" class="chip' + (state.taskFilter === f[0] ? ' active' : '') +
      '" data-task-filter="' + f[0] + '">' + f[1] +
      '<span class="chip-count">' + countFor(f[0]) + '</span></button>';
  }).join('') + '</div>';

  if (isManager()) {
    var assignees = state.users.filter(function (u) {
      return String(u.id) !== String(me.id) && u.role !== 'ceo';
    });
    html += '<section class="card form-card" style="margin-bottom:16px">' +
      '<h3>➕ Beri Tugas Baru</h3><p>Tugaskan pekerjaan ke anggota tim Anda.</p>' +
      '<form id="task-form" class="form-grid">' +
      '<label class="field"><span>Judul tugas *</span>' +
      '<input type="text" name="title" required maxlength="200" placeholder="Contoh: Upload 5 video hari ini"></label>' +
      '<label class="field"><span>Deskripsi</span>' +
      '<textarea name="description" maxlength="2000" placeholder="Detail tugas, target, dan catatan penting…"></textarea></label>' +
      '<div class="form-grid form-grid-2">' +
      '<label class="field"><span>Ditugaskan ke *</span><select name="assignee_id" required>' +
      '<option value="">— Pilih karyawan —</option>' +
      assignees.map(function (u) {
        return '<option value="' + esc(u.id) + '">' + esc(u.name || u.username) +
          (u.jabatan ? ' — ' + esc(u.jabatan) : '') +
          (u.divisi ? ' (' + esc(u.divisi) + ')' : '') + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field"><span>Perusahaan</span><select name="company_id">' +
      '<option value="">— Tanpa perusahaan —</option>' +
      state.companies.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(c.name) +
          (c.platform ? ' (' + esc(c.platform) + ')' : '') + '</option>';
      }).join('') + '</select></label></div>' +
      '<p class="form-error" id="task-error" role="alert" hidden></p>' +
      '<button type="submit" class="btn btn-gold">Kirim Tugas</button></form></section>';
  }

  html += list.length ? list.map(taskCard).join('')
    : emptyState('Tidak ada tugas', state.taskFilter === 'saya'
        ? 'Belum ada tugas untuk Anda.' : 'Tidak ada tugas pada filter ini.');
  return html;
}

/* ---------------- Laporan ---------------- */
function viewLaporan() {
  var myTasks = state.tasks.filter(function (t) {
    return String(t.assignee_id) === String(state.me.id);
  });
  var taskOptions = (myTasks.length ? myTasks : state.tasks);
  var html = pageHead('Laporan', 'Tulis laporan kerja dan lihat laporan tim Anda.');
  html += '<section class="card form-card" style="margin-bottom:16px">' +
    '<h3>📝 Tulis Laporan</h3><p>Sampaikan hasil kerja, kendala, atau catatan hari ini.</p>' +
    '<form id="report-form" class="form-grid">' +
    '<label class="field"><span>Judul laporan *</span>' +
    '<input type="text" name="title" required maxlength="200" placeholder="Contoh: Laporan kerja hari ini"></label>' +
    '<label class="field"><span>Isi laporan *</span>' +
    '<textarea name="body" required maxlength="5000" placeholder="Tulis hasil kerja, progres, dan kendala yang dihadapi…"></textarea></label>' +
    '<label class="field"><span>Tugas terkait (opsional)</span><select name="task_id">' +
    '<option value="">— Tidak terkait tugas tertentu —</option>' +
    taskOptions.map(function (t) {
      return '<option value="' + esc(t.id) + '">' + esc(t.title) +
        ' (' + esc(STATUS_LABEL[t.status] || t.status) + ')</option>';
    }).join('') + '</select></label>' +
    '<p class="form-error" id="report-error" role="alert" hidden></p>' +
    '<button type="submit" class="btn btn-gold">Kirim Laporan</button></form></section>';

  html += '<section class="section" style="margin-top:0"><div class="section-head">' +
    '<h3>Semua Laporan</h3><small>' + state.reports.length + ' laporan</small></div>';
  html += state.reports.length ? state.reports.map(reportCard).join('')
    : emptyState('Belum ada laporan', 'Jadilah yang pertama menulis laporan.');
  html += '</section>';
  return html;
}

/* ---------------- Karyawan ---------------- */
function karyawanCard(u) {
  var c = taskCountsFor(u.id);
  var company = u.company_id ? companyById(u.company_id) : null;
  var manager = u.manager_id ? userById(u.manager_id) : null;
  var isCeo = state.me && state.me.role === 'ceo';
  var resetHtml = '';
  if (isCeo && String(u.id) !== String(state.me.id)) {
    if (String(state.resetUserId) === String(u.id)) {
      resetHtml = '<form class="reset-box" data-reset-form="' + esc(u.id) + '">' +
        '<p>Atur password baru untuk <b>' + esc(u.name || u.username) + '</b> (@' + esc(u.username) +
        '). Sampaikan password baru ini langsung ke karyawan yang bersangkutan.</p>' +
        '<label class="field"><span>Password baru *</span>' +
        '<input type="text" name="password" required minlength="7" autocomplete="off" ' +
        'placeholder="Minimal 6 karakter"></label>' +
        '<p class="form-error" data-reset-error role="alert" hidden></p>' +
        '<div class="row wrap"><button type="submit" class="btn btn-gold btn-sm">Simpan Password Baru</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-reset-cancel>Batal</button></div></form>';
    } else {
      resetHtml = '<div class="task-actions">' +
        '<button type="button" class="btn btn-danger-soft btn-sm" data-reset-open="' + esc(u.id) +
        '">🔑 Reset Password</button></div>';
    }
  }
  return '<article class="card karyawan-card">' +
    '<div class="row">' + avatarHtml(u) +
    '<div class="who grow"><strong class="ellipsis">' + esc(u.name || u.username) +
    (state.me && String(u.id) === String(state.me.id) ? ' <span class="faint small">(Anda)</span>' : '') + '</strong>' +
    '<small class="ellipsis">' + esc([u.jabatan, u.code ? 'Kode ' + u.code : null, '@' + u.username]
      .filter(Boolean).join(' · ')) + '</small></div>' +
    '<span class="badge ' + (u.online ? 'badge-online' : 'badge-offline') + '">' +
    (u.online ? '● Online' : 'Offline') + '</span></div>' +
    '<div class="badges"><span class="badge badge-role">' + esc(roleLabel(u.role)) + '</span>' +
    (u.divisi ? '<span class="badge badge-divisi">' + esc(u.divisi) + '</span>' : '') +
    (company ? '<span class="badge badge-company">' + esc(company.name) + '</span>' : '') +
    platformBadges(u) + '</div>' +
    '<div class="task-meta"><span>' + esc(presenceText(u)) + '</span>' +
    (manager ? '<span>Atasan: <b>' + esc(manager.name || manager.username) + '</b></span>' : '') + '</div>' +
    '<div class="task-counts">' +
    '<div class="task-count c-baru"><b>' + c.baru + '</b><span>Baru</span></div>' +
    '<div class="task-count c-dikerjakan"><b>' + c.dikerjakan + '</b><span>Dikerjakan</span></div>' +
    '<div class="task-count c-selesai"><b>' + c.selesai + '</b><span>Selesai</span></div>' +
    '</div>' + resetHtml + '</article>';
}

function viewKaryawan() {
  var divisiList = [];
  state.users.forEach(function (u) {
    if (u.divisi && divisiList.indexOf(u.divisi) === -1) divisiList.push(u.divisi);
  });
  divisiList.sort();
  var q = state.karyawanSearch.trim().toLowerCase();
  var list = state.users.filter(function (u) {
    if (state.karyawanDivisi !== 'semua' && u.divisi !== state.karyawanDivisi) return false;
    if (!q) return true;
    var hay = [u.name, u.username, u.code, u.jabatan, u.divisi, roleLabel(u.role),
      platformsOf(u).join(' ')].filter(Boolean).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }).sort(function (a, b) {
    if (!!b.online !== !!a.online) return b.online ? 1 : -1;
    return String(a.name || a.username).localeCompare(String(b.name || b.username), 'id');
  });

  var html = pageHead('Karyawan', state.users.length + ' karyawan · ' +
    state.users.filter(function (u) { return u.online; }).length + ' sedang online.');
  html += '<div class="toolbar">' +
    '<input type="search" class="search-input" id="karyawan-search" ' +
    'placeholder="🔎 Cari nama, kode, jabatan, platform…" value="' + esc(state.karyawanSearch) +
    '" aria-label="Cari karyawan">' +
    '<select class="filter-select" id="karyawan-divisi" aria-label="Filter divisi">' +
    '<option value="semua">Semua divisi</option>' +
    divisiList.map(function (d) {
      return '<option value="' + esc(d) + '"' +
        (state.karyawanDivisi === d ? ' selected' : '') + '>' + esc(d) + '</option>';
    }).join('') + '</select></div>';
  html += '<div id="karyawan-list">' + karyawanListHtml(list) + '</div>';
  return html;
}
function karyawanListHtml(list) {
  if (!list.length) return emptyState('Karyawan tidak ditemukan', 'Coba ubah kata kunci atau filter divisi.');
  return '<div class="grid grid-2">' + list.map(karyawanCard).join('') + '</div>';
}

/* ---------------- Aktivitas ---------------- */
function viewAktivitas() {
  var html = pageHead('Aktivitas', 'Riwayat aktivitas tim yang dapat Anda pantau.');
  html += state.activity.length
    ? '<div class="card">' + state.activity.map(activityItem).join('') + '</div>'
    : emptyState('Belum ada aktivitas', 'Aktivitas tim akan tercatat di sini.');
  return html;
}

/* ---------------- Akun ---------------- */
function viewAkun() {
  var me = state.me;
  var company = me.company_id ? companyById(me.company_id) : null;
  var manager = me.manager_id ? userById(me.manager_id) : null;
  var c = taskCountsFor(me.id);
  function pl(label, value) {
    return '<div class="pl-row"><dt>' + esc(label) + '</dt><dd>' + value + '</dd></div>';
  }
  var html = pageHead('Akun Saya', 'Profil dan pengaturan akun Anda.');
  html += '<section class="hero"><div class="hero-profile" style="margin-top:0">' +
    avatarHtml(me, 'avatar-lg') +
    '<div class="who"><strong>' + esc(me.name || me.username) + '</strong>' +
    '<small>' + esc([me.jabatan, '@' + me.username].filter(Boolean).join(' · ')) + '</small></div></div>' +
    '<div class="badges"><span class="badge badge-role">' + esc(roleLabel(me.role)) + '</span>' +
    (me.divisi ? '<span class="badge badge-divisi">' + esc(me.divisi) + '</span>' : '') +
    platformBadges(me) + '</div></section>';

  html += '<section class="card" style="margin-top:14px"><dl class="profile-list">' +
    pl('Nama lengkap', esc(me.name || '-')) +
    pl('Username', esc('@' + me.username)) +
    pl('Kode karyawan', esc(me.code || '-')) +
    pl('Peran', esc(roleLabel(me.role))) +
    pl('Jabatan', esc(me.jabatan || '-')) +
    pl('Divisi', esc(me.divisi || '-')) +
    pl('Perusahaan', esc(company ? company.name : '-')) +
    pl('Platform', platformsOf(me).length ? esc(platformsOf(me).join(', ')) : '-') +
    pl('Atasan langsung', esc(manager ? (manager.name || manager.username) : '-')) +
    pl('Status', me.online ? 'Online sekarang' : esc(presenceText(me))) +
    pl('Tugas saya', c.baru + ' baru · ' + c.dikerjakan + ' dikerjakan · ' + c.selesai + ' selesai') +
    '</dl></section>';

  html += '<section class="card form-card" style="margin-top:14px">' +
    '<h3>🔒 Ganti Password</h3><p>Gunakan password yang kuat dan jangan bagikan ke siapa pun.</p>' +
    '<form id="change-password-form" class="form-grid">' +
    '<label class="field"><span>Password saat ini *</span>' +
    '<input type="password" name="current_password" required autocomplete="current-password"></label>' +
    '<label class="field"><span>Password baru *</span>' +
    '<input type="password" name="new_password" required minlength="7" autocomplete="new-password" ' +
    'placeholder="Minimal 6 karakter"></label>' +
    '<label class="field"><span>Ulangi password baru *</span>' +
    '<input type="password" name="new_password_repeat" required minlength="7" autocomplete="new-password"></label>' +
    '<p class="form-error" id="change-password-error" role="alert" hidden></p>' +
    '<p class="form-ok" id="change-password-ok" role="status" hidden></p>' +
    '<button type="submit" class="btn btn-gold">Simpan Password Baru</button></form></section>';
  return html;
}

/* ---------------- actions ---------------- */
function setBusy(form, busy) {
  form.querySelectorAll('button[type="submit"]').forEach(function (b) {
    b.disabled = busy;
    if (busy) { b.setAttribute('data-label', b.textContent); b.textContent = 'Memproses…'; }
    else if (b.getAttribute('data-label')) b.textContent = b.getAttribute('data-label');
  });
}
function showFormError(id, msg) {
  var el = document.getElementById(id);
  if (!el) { toast(msg, true); return; }
  el.textContent = msg;
  el.hidden = !msg;
}

function handleLogin(e) {
  e.preventDefault();
  var form = e.target;
  showFormError('login-error', '');
  setBusy(form, true);
  api('/api/login', {
    method: 'POST', allow401: true,
    body: {
      username: $('#login-username').value.trim(),
      password: $('#login-password').value
    }
  }).then(function (data) {
    state.me = data.user || null;
    $('#login-password').value = '';
    showApp();
    $('#loading').hidden = false;
    return loadDashboard();
  }).catch(function (err) {
    showFormError('login-error', err.message || 'Gagal masuk. Periksa username dan password Anda.');
  }).then(function () {
    setBusy(form, false);
    $('#loading').hidden = true;
  });
}

function handleLogout() {
  var btn = $('#logout-btn');
  btn.disabled = true;
  api('/api/logout', { method: 'POST', body: {}, allow401: true })
    .catch(function () { /* tetap keluar di sisi klien */ })
    .then(function () {
      btn.disabled = false;
      state.users = []; state.tasks = []; state.reports = []; state.activity = [];
      state.chats = []; state.chatEmployeeId = null; state.chatMessages = [];
      state.view = 'chat';
      showLogin();
      toast('Anda telah keluar. Sampai jumpa!');
    });
}

function handleTaskCreate(e) {
  e.preventDefault();
  var form = e.target;
  var fd = new FormData(form);
  showFormError('task-error', '');
  setBusy(form, true);
  var companyId = fd.get('company_id');
  api('/api/tasks', {
    method: 'POST',
    body: {
      title: String(fd.get('title') || '').trim(),
      description: String(fd.get('description') || '').trim(),
      assignee_id: isNaN(Number(fd.get('assignee_id'))) ? fd.get('assignee_id') : Number(fd.get('assignee_id')),
      company_id: companyId ? (isNaN(Number(companyId)) ? companyId : Number(companyId)) : null
    }
  }).then(function () {
    toast('Tugas berhasil dikirim.');
    return loadDashboard();
  }).catch(function (err) {
    if (err.status !== 401) showFormError('task-error', err.message || 'Gagal mengirim tugas.');
  }).then(function () { setBusy(form, false); });
}

function handleTaskStatus(btn) {
  var id = btn.getAttribute('data-task-status');
  var status = btn.getAttribute('data-status');
  btn.disabled = true;
  api('/api/tasks/' + encodeURIComponent(id) + '/status', {
    method: 'PATCH', body: { status: status }
  }).then(function () {
    toast('Status tugas diubah menjadi "' + (STATUS_LABEL[status] || status) + '".');
    return loadDashboard();
  }).catch(function (err) {
    btn.disabled = false;
    if (err.status !== 401) toast(err.message || 'Gagal mengubah status tugas.', true);
  });
}

function handleReportCreate(e) {
  e.preventDefault();
  var form = e.target;
  var fd = new FormData(form);
  showFormError('report-error', '');
  setBusy(form, true);
  var body = {
    title: String(fd.get('title') || '').trim(),
    body: String(fd.get('body') || '').trim()
  };
  var taskId = fd.get('task_id');
  if (taskId) body.task_id = isNaN(Number(taskId)) ? taskId : Number(taskId);
  api('/api/reports', { method: 'POST', body: body }).then(function () {
    toast('Laporan berhasil dikirim.');
    return loadDashboard();
  }).catch(function (err) {
    if (err.status !== 401) showFormError('report-error', err.message || 'Gagal mengirim laporan.');
  }).then(function () { setBusy(form, false); });
}

function handleResetPassword(e) {
  e.preventDefault();
  var form = e.target;
  var userId = form.getAttribute('data-reset-form');
  var password = String(new FormData(form).get('password') || '');
  var errEl = form.querySelector('[data-reset-error]');
  if (errEl) errEl.hidden = true;
  setBusy(form, true);
  api('/api/users/' + encodeURIComponent(userId) + '/reset-password', {
    method: 'POST', body: { password: password }
  }).then(function () {
    state.resetUserId = null;
    toast('Password karyawan berhasil direset.');
    return loadDashboard();
  }).catch(function (err) {
    if (err.status !== 401 && errEl) {
      errEl.textContent = err.message || 'Gagal mereset password.';
      errEl.hidden = false;
    }
  }).then(function () { setBusy(form, false); });
}

function handleChangePassword(e) {
  e.preventDefault();
  var form = e.target;
  var fd = new FormData(form);
  var current = String(fd.get('current_password') || '');
  var next = String(fd.get('new_password') || '');
  var repeat = String(fd.get('new_password_repeat') || '');
  showFormError('change-password-error', '');
  var okEl = $('#change-password-ok');
  if (okEl) okEl.hidden = true;
  if (next !== repeat) {
    showFormError('change-password-error', 'Password baru dan ulangannya tidak sama.');
    return;
  }
  if (next === current) {
    showFormError('change-password-error', 'Password baru harus berbeda dari password saat ini.');
    return;
  }
  setBusy(form, true);
  api('/api/change-password', {
    method: 'POST',
    body: { current_password: current, new_password: next }
  }).then(function () {
    form.reset();
    if (okEl) { okEl.textContent = 'Password berhasil diganti.'; okEl.hidden = false; }
    toast('Password berhasil diganti.');
  }).catch(function (err) {
    if (err.status !== 401) showFormError('change-password-error', err.message || 'Gagal mengganti password.');
  }).then(function () { setBusy(form, false); });
}

/* ---------------- events ---------------- */
document.addEventListener('DOMContentLoaded', function () {
  $('#login-form').addEventListener('submit', handleLogin);
  $('#pw-toggle').addEventListener('click', function () {
    var input = $('#login-password');
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    this.textContent = show ? 'Sembunyi' : 'Lihat';
    this.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
    input.focus();
  });
  $('#logout-btn').addEventListener('click', handleLogout);
  $('#refresh-btn').addEventListener('click', function () {
    loadDashboard().then(function () { toast('Data diperbarui.'); });
    if (state.view === 'chat' && state.chatEmployeeId) loadChatMessages(state.chatEmployeeId, true);
  });
  startChatPolling();
  $('#main-nav').addEventListener('click', function (e) {
    var item = e.target.closest('.nav-item');
    if (item) setView(item.getAttribute('data-view'));
  });

  var view = $('#view');
  view.addEventListener('click', function (e) {
    var chatOpen = e.target.closest('[data-chat-open]');
    if (chatOpen) { openChat(chatOpen.getAttribute('data-chat-open')); return; }
    if (e.target.closest('[data-chat-back]')) { closeChat(); return; }
    var gotoBtn = e.target.closest('[data-goto]');
    if (gotoBtn) { setView(gotoBtn.getAttribute('data-goto')); return; }
    var chip = e.target.closest('[data-task-filter]');
    if (chip) { state.taskFilter = chip.getAttribute('data-task-filter'); renderView(); return; }
    var statusBtn = e.target.closest('[data-task-status]');
    if (statusBtn) { handleTaskStatus(statusBtn); return; }
    var resetOpen = e.target.closest('[data-reset-open]');
    if (resetOpen) {
      state.resetUserId = resetOpen.getAttribute('data-reset-open');
      renderView();
      var input = view.querySelector('[data-reset-form] input[name="password"]');
      if (input) input.focus();
      return;
    }
    if (e.target.closest('[data-reset-cancel]')) {
      state.resetUserId = null;
      renderView();
    }
  });
  view.addEventListener('submit', function (e) {
    if (e.target.id === 'chat-form') handleChatSend(e);
    else if (e.target.id === 'task-form') handleTaskCreate(e);
    else if (e.target.id === 'report-form') handleReportCreate(e);
    else if (e.target.id === 'change-password-form') handleChangePassword(e);
    else if (e.target.hasAttribute('data-reset-form')) handleResetPassword(e);
  });
  view.addEventListener('keydown', function (e) {
    if (e.target.id === 'chat-input' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      var form = $('#chat-form');
      if (form) form.requestSubmit();
    }
  });
  view.addEventListener('input', function (e) {
    if (e.target.id === 'chat-input') {
      e.target.style.height = 'auto';
      e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
    }
    if (e.target.id === 'karyawan-search') {
      state.karyawanSearch = e.target.value;
      refreshKaryawanList();
    }
  });
  view.addEventListener('change', function (e) {
    if (e.target.id === 'karyawan-divisi') {
      state.karyawanDivisi = e.target.value;
      refreshKaryawanList();
    }
  });

  /* sesi yang masih aktif langsung masuk aplikasi */
  $('#loading').hidden = false;
  api('/api/me', { allow401: true }).then(function (data) {
    if (data && data.user) {
      state.me = data.user;
      showApp();
      return loadDashboard();
    }
    showLogin();
  }).catch(function () {
    showLogin();
  }).then(function () { $('#loading').hidden = true; });
});

function refreshKaryawanList() {
  var wrap = $('#karyawan-list');
  if (!wrap) { renderView(); return; }
  var q = state.karyawanSearch.trim().toLowerCase();
  var list = state.users.filter(function (u) {
    if (state.karyawanDivisi !== 'semua' && u.divisi !== state.karyawanDivisi) return false;
    if (!q) return true;
    var hay = [u.name, u.username, u.code, u.jabatan, u.divisi, roleLabel(u.role),
      platformsOf(u).join(' ')].filter(Boolean).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }).sort(function (a, b) {
    if (!!b.online !== !!a.online) return b.online ? 1 : -1;
    return String(a.name || a.username).localeCompare(String(b.name || b.username), 'id');
  });
  wrap.innerHTML = karyawanListHtml(list);
}
