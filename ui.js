/* Shiglo Attendance — screens */
'use strict';
const SESSION = { token: '' };
const UI = { month: ymOf(new Date()), q: '', co: '' };
/* companies: each staff belongs to one; pages can be filtered company-wise */
const companies = () => { const c = (S.settings.companies || []).map(x => String(x).trim()).filter(Boolean); return c.length ? c : [S.settings.company]; };
const empCo = e => e.company && companies().includes(e.company) ? e.company : companies()[0];
const inCo = e => !!e && (!UI.co || empCo(e) === UI.co);
function coSel() {
  const cs = companies(); if (cs.length < 2) return '';
  if (UI.co && !cs.includes(UI.co)) UI.co = '';
  return `<select style="width:auto" aria-label="Company" onchange="UI.co=this.value;go()"><option value="">Sab companies</option>${cs.map(c => `<option value="${esc(c)}" ${UI.co === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>`;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- small helpers ---------- */
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', ms); }
function openDlg(title, html, wide) { $('#dlgT').textContent = title; $('#dlgB').innerHTML = html; $('#dlg').style.width = wide ? 'min(860px,96vw)' : ''; if (!$('#dlg').open) $('#dlg').showModal(); }
function closeDlg() { const d = $('#dlg'); if (d.open) d.close(); if (window._dlgClose) { const f = window._dlgClose; window._dlgClose = null; f(); } }
$('#dlg').addEventListener('close', () => { if (window._dlgClose) { const f = window._dlgClose; window._dlgClose = null; f(); } });
function ask(msg, { input, okText = 'Haan', danger } = {}) {
  return new Promise(res => {
    const d = document.createElement('dialog');
    d.innerHTML = `<div class="db" style="padding:20px"><p style="margin-top:0;font-weight:600">${esc(msg)}</p>${input ? `<input id="askIn" type="${input}" autocomplete="off">` : ''}<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" id="askNo">Cancel</button><button class="btn p" id="askOk" style="${danger ? 'background:var(--bad);border-color:var(--bad)' : ''}">${esc(okText)}</button></div></div>`;
    document.body.appendChild(d); d.showModal();
    const done = v => { d.close(); d.remove(); res(v); };
    d.querySelector('#askNo').onclick = () => done(null);
    d.querySelector('#askOk').onclick = () => done(input ? d.querySelector('#askIn').value : true);
    if (input) { const i = d.querySelector('#askIn'); i.focus(); i.onkeydown = e => { if (e.key === 'Enter') done(i.value); }; }
    d.addEventListener('cancel', e => { e.preventDefault(); done(null); });
  });
}
const initials = n => (n || '?').split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
const avatar = (e, size) => e.photo ? `<img class="av" src="${esc(e.photo)}" alt="" ${size ? `style="width:${size}px;height:${size}px"` : ''}>` : `<div class="av" ${size ? `style="width:${size}px;height:${size}px"` : ''}>${esc(initials(e.name))}</div>`;
const CODE_NAME = { P: 'Present', A: 'Absent', HD: 'Half day', L: 'Paid leave', WO: 'Week off', H: 'Holiday', NM: 'Not marked' };
function monthPicker() { return `<div class="row"><input type="month" id="mp" value="${UI.month}" style="width:auto" onchange="UI.month=this.value||UI.month;go()">${coSel()}</div>`; }
function download(name, text, type = 'text/csv') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

/* ---------- icons ---------- */
const IC = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  kiosk: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.5"/>',
  staff: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.7c1.9.8 3.1 2.6 3.5 5.3"/>',
  register: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 13h2M11 13h2M15 13h2M7 17h2M11 17h2"/>',
  money: '<rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="12" cy="12.5" r="3"/><path d="M6 10v5M18 10v5"/>',
  salary: '<path d="M6 3h12M6 8h12M14 21L7 13h3a5 5 0 000-10"/>',
  logout: '<path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const NAV = [['home', 'Aaj'], ['kiosk', 'Face'], ['staff', 'Staff'], ['register', 'Register'], ['money', 'Advance'], ['salary', 'Salary'], ['settings', 'Settings']];

/* ---------- boot & login ---------- */
async function boot() {
  try { await LocalStore.open(); } catch (e) { $('#root').innerHTML = `<div class="login"><div class="card"><h1>Error</h1><p>Browser storage nahi khul raha: ${esc(e.message)}</p></div></div>`; return; }
  if (remoteMode()) RemoteStore.url = CFG.url;
  updateQueueBadge();
  if (CFG.token) { SESSION.token = CFG.token; RemoteStore.token = CFG.token; try { await startApp(); return; } catch (e) { console.warn(e); } }
  showLogin();
}
async function showLogin(err) {
  const auth = remoteMode() ? null : await LocalStore.get('meta', 'auth');
  const setup = !remoteMode() && !auth;
  $('#root').innerHTML = `<div class="login"><form class="card" id="lf">
    <h1>${setup ? 'Naya setup' : 'Login'}</h1>
    <p class="mute" style="margin-top:0">${setup ? 'Company ka naam aur admin password set karein.' : 'Shiglo Attendance · admin password daalein'}</p>
    ${setup ? `<label>Company name</label><input id="lco" value="${esc(DEFAULTS.company)}">` : ''}
    <label>Password</label><input id="lpw" type="password" autocomplete="current-password" required>
    ${setup ? '<label>Password dobara</label><input id="lpw2" type="password" required>' : ''}
    <label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="lrem" style="width:auto" checked> Is device par login yaad rakhein</label>
    ${err ? `<p style="color:var(--bad);font-weight:600">${esc(err)}</p>` : ''}
    <button class="btn p" style="width:100%;margin-top:14px">${setup ? 'Setup karein' : 'Login'}</button>
    <p class="small mute" style="margin-bottom:0">Data: <b>${remoteMode() ? 'Google Sheet (sab devices)' : 'Sirf is device par'}</b> · <a href="#" id="lconn">${remoteMode() ? 'Badlein' : 'Google Sheet se connect karein'}</a></p>
  </form></div>`;
  $('#lconn').onclick = e => { e.preventDefault(); connectDialog(); };
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const pw = $('#lpw').value; if (pw.length < 4) return showLogin('Password kam se kam 4 akshar ka ho');
    if (setup && pw !== $('#lpw2').value) return showLogin('Dono password same nahi hain');
    const tok = await passToken(pw);
    try {
      if (remoteMode()) {
        RemoteStore.token = tok;
        try {
          const r = await RemoteStore.call({ action: 'auth' });
          if (r && r.setup) toast('Naya password set ho gaya');
          cacheSet('auth_remote', tok);
        } catch (er) {
          if (er.server || await cacheGet('auth_remote') !== tok) throw er.server ? er : new Error('Internet nahi hai. Pehli baar login ke liye net chahiye.');
          toast('Offline login — net aane par data sync hoga', 3500);
        }
      } else if (setup) {
        await LocalStore.put('meta', { id: 'auth', hash: tok });
        await LocalStore.put('settings', { ...DEFAULTS, company: $('#lco').value.trim() || DEFAULTS.company });
      } else if (auth.hash !== tok) return showLogin('Galat password');
    } catch (er) { return showLogin(er.message || 'Connect nahi ho paaya'); }
    SESSION.token = tok;
    if ($('#lrem').checked) { CFG.token = tok; saveCfg(); }
    try { await startApp(); } catch (er) { showLogin(er.message); }
  };
}
function connectDialog() {
  openDlg('Google Sheet se connect', `<p class="small mute" style="margin-top:0">Setup guide ke step 1 me mila hua <b>Web app URL</b> yahan paste karein. Isse phone, laptop aur kiosk sab ek hi data dekhenge.</p>
   <label>Apps Script Web app URL</label><input id="curl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(CFG.url || '')}">
   <div class="row" style="margin-top:14px"><button class="btn p" id="cok">Save &amp; connect</button><button class="btn" id="cloc">Sirf is device par chalayein</button></div>`);
  $('#cok').onclick = async () => {
    const u = $('#curl').value.trim();
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(u)) return toast('URL sahi nahi lag raha');
    try { const r = await fetch(u); const j = await r.json(); if (!j.ok) throw 0; } catch { return toast('Is URL se connect nahi hua. Deploy "Anyone" access ke saath kiya hai?', 4000); }
    CFG.mode = 'sheet'; CFG.url = u; delete CFG.token; saveCfg(); RemoteStore.url = u; closeDlg(); toast('Connected. Ab password se login karein.'); showLogin();
  };
  $('#cloc').onclick = () => { CFG.mode = 'local'; delete CFG.token; saveCfg(); closeDlg(); showLogin(); };
}
async function startApp() {
  await loadBase();
  await loadMonth(ymOf(new Date()), true);
  flushQueue();
  $('#root').innerHTML = `<div id="app"><nav id="side"><div class="brand">${esc(S.settings.company)}<small>Attendance &amp; Salary</small><small id="offl" style="color:#fde68a">${S.offline ? 'Offline — net aane par sync hoga' : ''}</small></div>
    ${NAV.map(([k, l]) => `<a href="#${k}" data-r="${k}">${icon(k)}<span>${l}</span></a>`).join('')}<div class="sp"></div><a href="#" id="lout">${icon('logout')}<span>Logout</span></a></nav><main id="main"></main></div>`;
  $('#side').querySelector('[data-r=kiosk]').onclick = e => { e.preventDefault(); openKiosk(); };
  $('#lout').onclick = e => { e.preventDefault(); logout(); };
  if (CFG.kiosk) { $('#main').innerHTML = ''; return openKiosk(true); }
  go();
}
function logout() { delete CFG.token; CFG.kiosk = false; saveCfg(); SESSION.token = ''; RemoteStore.token = ''; location.hash = ''; showLogin(); }
addEventListener('hashchange', () => { if ($('#main')) go(); });
async function go() {
  if (K) return;                       // kiosk open: admin pages stay closed until password
  const r = location.hash.slice(1) || 'home';
  document.querySelectorAll('#side a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === r));
  if (r === 'home') UI.month = ymOf(new Date());
  const P = { home: pgHome, staff: pgStaff, register: pgRegister, money: pgMoney, salary: pgSalary, settings: pgSettings }[r] || pgHome;
  try { await P(); } catch (e) { console.error(e); $('#main').innerHTML = `<div class="card"><b>Error:</b> ${esc(e.message)}</div>`; }
}

/* ---------- HOME (today) ---------- */
async function pgHome() {
  const today = ymd(new Date()), M = await loadMonth(today.slice(0, 7));
  const emps = activeEmps().filter(inCo), info = emps.map(e => ({ e, d: dayInfo(e, today, M) }));
  const cnt = k => info.filter(x => x.d.code === k).length;
  const late = info.filter(x => x.d.late).length;
  const q = UI.q.toLowerCase();
  let due = '';
  const pm = prevMonth(today.slice(0, 7)), pd = payDate(pm);
  if (new Date().getDate() <= (+S.settings.payDay || 10) + 5 && emps.length) {
    await loadMonth(pm);
    const bal = S.emps.filter(e => (e.active !== false || (e.leftDate || '') >= pm + '-01') && inCo(e)).reduce((t, e) => t + Math.max(0, monthCalc(e, pm).balance), 0);
    if (bal > 0.5) due = `<a class="card" href="#salary" onclick="UI.month='${pm}'" style="display:block;margin-bottom:16px;text-decoration:none;color:inherit;border-color:var(--warn);background:var(--warnb)"><b>${monthName(pm)} ki salary ${fmtDate(ymd(pd))} ko deni hai</b> · baaki ${money(bal)} → dekhein</a>`;
  }
  $('#main').innerHTML = `${due}<div class="top"><div><h1>Aaj ki attendance</h1><div class="mute">${DAYS[new Date().getDay()]}, ${new Date().getDate()} ${monthName(today.slice(0, 7))} · Office ${t12(S.settings.start)} – ${t12(S.settings.end)}</div></div>
    <div class="row">${coSel()}<button class="btn p" onclick="openKiosk()">${icon('kiosk').replace('<svg', '<svg width="22" height="22"')} Face attendance shuru karein</button></div></div>
    <div class="stats"><div class="stat"><b>${emps.length}</b><span>Total staff</span></div><div class="stat ok"><b>${cnt('P')}</b><span>Present</span></div>
    <div class="stat bad"><b>${cnt('A')}</b><span>Absent</span></div><div class="stat warn"><b>${cnt('HD')}</b><span>Half day</span></div>
    <div class="stat warn"><b>${late}</b><span>Late aaye</span></div><div class="stat"><b>${cnt('NM')}</b><span>Abhi nahi aaye</span></div></div>
    ${emps.length ? `<input id="hq" placeholder="Naam se dhoondhein…" value="${esc(UI.q)}" style="margin-bottom:12px">` : `<div class="card"><h3>Pehle staff add karein</h3><p class="mute">Staff page par jaa kar har employee ka naam, salary aur face photo register karein.</p><a class="btn p" href="#staff">Staff add karein</a></div>`}
    <div class="list">${info.filter(x => !q || x.e.name.toLowerCase().includes(q)).map(({ e, d }) => `
      <div class="emp">${avatar(e)}<div class="info"><div class="nm">${esc(e.name)}</div>
      <div class="small mute">${d.inT ? `In ${t12(d.inT)}` : '—'}${d.outT ? ` · Out ${t12(d.outT)}` : ''}${d.worked ? ` · ${hm(d.worked)}` : ''}</div>
      <div style="margin-top:4px">${d.code && d.code !== 'NM' ? `<span class="tag ${d.code}">${CODE_NAME[d.code]}</span> ` : ''}${d.late ? `<span class="tag late">Late ${d.late}m</span> ` : ''}${d.ot ? `<span class="tag P">OT ${hm(d.ot)}</span>` : ''}${d.ov?.status ? ' <span class="small mute">(manual)</span>' : ''}</div></div>
      <div class="seg">${['P', 'A', 'HD', 'L'].map(k => `<button class="${k} ${d.ov?.status === k || (!d.ov?.status && d.code === k) ? 'on' : ''}" title="${CODE_NAME[k]}" onclick="quickMark('${e.id}','${k}')">${k}</button>`).join('')}</div></div>`).join('')}</div>`;
  const hq = $('#hq'); if (hq) hq.oninput = () => { UI.q = hq.value; const pos = hq.selectionStart; pgHome().then(() => { const n = $('#hq'); n.focus(); n.setSelectionRange(pos, pos); }); };
}
async function quickMark(empId, k) {
  const today = ymd(new Date()), M = await loadMonth(today.slice(0, 7));
  const id = empId + '_' + today, ex = M.days.find(x => x.id === id);
  if (ex && ex.status === k && !ex.in && !ex.out) { M.days = M.days.filter(x => x.id !== id); await store.del('days', id); }
  else { const o = { ...(ex || {}), id, empId, date: today, month: today.slice(0, 7), status: k }; M.days = M.days.filter(x => x.id !== id).concat(o); await store.put('days', o); }
  pgHome();
}

/* ---------- STAFF ---------- */
async function pgStaff() {
  const all = [...S.emps].filter(inCo).sort((a, b) => (a.active === false) - (b.active === false) || a.name.localeCompare(b.name));
  $('#main').innerHTML = `<div class="top"><div><h1>Staff</h1><div class="mute">${activeEmps().length} active · ${activeEmps().filter(e => e.faces?.length).length} ka face registered</div></div><div class="row">${coSel()}<button class="btn p" onclick="editEmp()">+ Staff add karein</button></div></div>
   <div class="list">${all.map(e => `<div class="emp" style="cursor:pointer;${e.active === false ? 'opacity:.55' : ''}" onclick="editEmp('${e.id}')">${avatar(e)}
     <div class="info"><div class="nm">${esc(e.name)}${e.code ? ` <span class="mute">(${esc(e.code)})</span>` : ''} ${e.active === false ? '<span class="tag">Left</span>' : ''}</div><div class="small mute">${esc(e.designation || '')}${e.phone ? ' · ' + esc(e.phone) : ''}${companies().length > 1 ? ' · <b>' + esc(empCo(e)) + '</b>' : ''}</div></div>
     <div style="text-align:right"><b>${money(e.salary)}</b><div class="small mute">${e.salaryType === 'daily' ? 'per day' : 'per month'}</div></div>
     <span class="tag ${e.faces?.length ? 'P' : 'A'}">${e.faces?.length ? 'Face ✓ ' + e.faces.length : 'Face nahi'}</span></div>`).join('') || '<p class="mute">Abhi koi staff nahi hai.</p>'}</div>`;
}
function editEmp(id) {
  const e = id ? empById(id) : { salaryType: 'monthly', active: true, otAllowed: true, joinDate: ymd(new Date()) };
  openDlg(id ? e.name : 'Naya staff', `<form id="ef"><div class="grid2">
    <div><label>Naam *</label><input id="en" required value="${esc(e.name || '')}"></div>
    <div><label>Employee code (jaise A1)</label><input id="ecd" value="${esc(e.code || '')}"></div>
    <div><label>Mobile</label><input id="eph" inputmode="tel" value="${esc(e.phone || '')}"></div>
    <div><label>Designation / kaam</label><input id="eds" value="${esc(e.designation || '')}"></div>
    <div><label>Joining date</label><input id="ejd" type="date" value="${esc(e.joinDate || '')}"></div>
    <div><label>Salary type</label><select id="est"><option value="monthly">Monthly</option><option value="daily" ${e.salaryType === 'daily' ? 'selected' : ''}>Daily (per din)</option></select></div>
    <div><label>Salary ₹</label><input id="esa" type="number" min="0" inputmode="numeric" value="${esc(e.salary || '')}" required></div>
    ${companies().length > 1 ? `<div><label>Company</label><select id="eco">${companies().map(c => `<option value="${esc(c)}" ${(e.id ? empCo(e) : (UI.co || companies()[0])) === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>` : ''}</div>
    <label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="eot" style="width:auto" ${e.otAllowed !== false ? 'checked' : ''}> Overtime milega</label>
    ${id ? `<label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="eac" style="width:auto" ${e.active !== false ? 'checked' : ''}> Active (kaam par hai)</label>` : ''}
    <button class="btn p" style="margin-top:12px">Save</button></form>
    ${id ? `<hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><h3>Face (attendance ke liye)</h3>
     <p class="small mute">${e.faces?.length ? `${e.faces.length} face sample saved.` : 'Abhi face register nahi hai.'} Achhi roshni me, seedha camera ki taraf dekh kar register karein.</p>
     ${e.photo ? `<div class="thumbs"><img src="${esc(e.photo)}" alt=""></div>` : ''}
     <div class="row" style="margin-top:10px"><button class="btn p" onclick="registerFace('${id}')">Camera se register</button>
     <label class="btn" style="margin:0;color:var(--ink)">Photo upload<input type="file" accept="image/*" multiple hidden onchange="uploadFaces('${id}',this.files)"></label>
     ${e.faces?.length ? `<button class="btn d" onclick="clearFaces('${id}')">Face data hatayein</button>` : ''}</div>
     <div class="row" style="margin-top:22px"><button class="btn d sm" onclick="deleteEmp('${id}')">Staff delete karein</button></div>` : ''}`);
  $('#ef').onsubmit = async ev => {
    ev.preventDefault();
    const o = { ...e, id: e.id || uid(), name: $('#en').value.trim(), code: $('#ecd').value.trim(), phone: $('#eph').value.trim(), designation: $('#eds').value.trim(), joinDate: $('#ejd').value, salaryType: $('#est').value, salary: +$('#esa').value || 0, otAllowed: $('#eot').checked, company: $('#eco') ? $('#eco').value : (e.company || companies()[0]) };
    if (id) { o.active = $('#eac').checked; if (!o.active && !o.leftDate) o.leftDate = ymd(new Date()); if (o.active) delete o.leftDate; }
    await store.put('employees', o);
    S.emps = S.emps.filter(x => x.id !== o.id).concat(o);
    toast('Save ho gaya'); if (!id) editEmp(o.id); else { closeDlg(); go(); }
    if (!id) go();
  };
}
async function deleteEmp(id) {
  const e = empById(id);
  if (!await ask(`${e.name} ko delete karein? Unki purani attendance salary report me nahi dikhegi. (Chhodne par "Active" hata dena behtar hai.)`, { okText: 'Delete', danger: true })) return;
  await store.del('employees', id); S.emps = S.emps.filter(x => x.id !== id); closeDlg(); go();
}
async function clearFaces(id) {
  if (!await ask('Is staff ka face data hata dein?', { danger: true, okText: 'Hatayein' })) return;
  const e = { ...empById(id), faces: [] }; delete e.photo; await saveEmp(e); editEmp(id);
}
async function saveEmp(e) { await store.put('employees', e); S.emps = S.emps.filter(x => x.id !== e.id).concat(e); }
async function uploadFaces(id, files) {
  toast('Photo check ho rahi hai…', 8000);
  try { await FACE.load(); } catch (er) { return toast(er.message, 5000); }
  const e = { ...empById(id) }; e.faces = [...(e.faces || [])]; let ok = 0, bad = 0;
  for (const f of files) {
    const img = new Image(); img.src = URL.createObjectURL(f);
    try { await img.decode(); const r = await FACE.best(img); if (r) { e.faces.push(FACE.round(r.desc)); if (!e.photo) e.photo = FACE.thumb(img, r.box); ok++; } else bad++; } catch { bad++; }
    URL.revokeObjectURL(img.src);
  }
  e.faces = e.faces.slice(-12);
  if (ok) await saveEmp(e);
  toast(`${ok} photo se face save hua${bad ? ` · ${bad} photo me chehra nahi mila` : ''}`, 4000); editEmp(id);
}
async function registerFace(id) {
  const e0 = empById(id);
  openDlg('Face register: ' + e0.name, `<div class="regcam"><video id="rv" playsinline muted></video><canvas id="rc"></canvas></div>
    <p id="rs" style="font-weight:700;font-size:18px">Camera chalu ho raha hai…</p><div class="thumbs" id="rt"></div>
    <p class="small mute">Seedha camera ki taraf dekhein, phir thoda left-right ghumaayein. 6 photo apne aap liye jayenge.</p>
    <div class="row"><button class="btn" id="rflip">Camera badlein</button></div>`);
  let stream = null, run = true, facing = 'user';
  const v = $('#rv'), c = $('#rc'), msg = t => { const el = $('#rs'); if (el) el.textContent = t; };
  window._dlgClose = () => { run = false; stopCamera(stream); };
  const e = { ...e0, faces: [...(e0.faces || [])] }; const got = []; let photo = null;
  try {
    const startP = FACE.load(msg); stream = await startCamera(v, facing); await startP;
    $('#rflip').onclick = async () => { facing = facing === 'user' ? 'environment' : 'user'; stopCamera(stream); stream = await startCamera(v, facing); };
    let last = 0;
    while (run && got.length < 6) {
      if (v.readyState < 2) { await sleep(100); continue; }
      const r = await FACE.best(v); if (!run) break;
      if (!r) { drawBox(c, v, null); msg('Chehra nahi dikh raha'); await sleep(120); continue; }
      const pct = r.box.width / v.videoWidth * 100;
      if (pct < 15) { drawBox(c, v, r.box, '#fbbf24'); msg('Thoda paas aaiye'); await sleep(120); continue; }
      drawBox(c, v, r.box, '#22c55e');
      if (Date.now() - last > 450) {
        last = Date.now(); got.push(FACE.round(r.desc));
        const t = FACE.thumb(v, r.box, 120); if (!photo) photo = FACE.thumb(v, r.box);
        const im = document.createElement('img'); im.src = t; $('#rt')?.appendChild(im);
        msg(`Photo ${got.length}/6 ✓`);
      }
      await sleep(80);
    }
    if (got.length >= 6) {
      e.faces = e.faces.concat(got).slice(-12); e.photo = photo || e.photo;
      await saveEmp(e); stopCamera(stream); run = false; window._dlgClose = null;
      toast(`${e.name} ka face register ho gaya ✓`); editEmp(id);
    }
  } catch (er) { msg(er.message || String(er)); }
}

/* ---------- KIOSK (face attendance) ---------- */
// Fast flow: no full-screen pause. Corners turn green when a face is recognised,
// only the person in front sees their own message, scanning continues right away.
let K = null;
async function openKiosk(auto) {
  if (!activeEmps().some(e => e.faces?.length)) { toast('Pehle Staff page par kam se kam ek face register karein', 4000); location.hash = 'staff'; return; }
  CFG.kiosk = true; saveCfg();        // this device is a kiosk: app reopens straight into the camera screen
  const el = document.createElement('div'); el.id = 'kiosk';
  el.innerHTML = `<div class="kh"><b>${esc(S.settings.company)}</b><span class="small" id="koff">${S.offline ? 'Offline' : ''}</span><span id="qbadge" class="small"></span>
    <button class="btn sm" id="kflip" aria-label="Camera badlein">⟲ Camera</button><button class="btn sm" id="kexit">Admin view</button></div>
    <div class="cam"><video id="kv" playsinline muted></video><canvas id="kc"></canvas><div class="frame" id="kfr"><i></i><i></i><i></i><i></i></div><div id="kdbg"></div><div id="kcard"></div><div id="kdim"></div></div>
    <div class="kst" id="kst"><div id="kmsg">Camera chalu ho raha hai…</div><div id="ksub"></div></div>`;
  document.body.appendChild(el);
  try { await document.documentElement.requestFullscreen?.(); } catch { }
  K = { el, run: true, facing: CFG.facing || 'user', track: null, cand: null, done: {}, holdUntil: 0, stream: null };
  try { K.audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { }
  try { speechSynthesis.getVoices(); speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { }
  updateQueueBadge();
  if (auto) {
    const tip = document.createElement('span'); tip.className = 'small'; tip.textContent = 'Awaaz ke liye screen ek baar touch karein'; el.querySelector('.kh b').after(tip);
    el.addEventListener('pointerdown', () => { tip.remove(); try { K.audio?.resume(); speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { } }, { once: true });
  }
  $('#kexit').onclick = closeKiosk;
  $('#kflip').onclick = async () => { K.facing = K.facing === 'user' ? 'environment' : 'user'; CFG.facing = K.facing; saveCfg(); stopCamera(K.stream); K.stream = await startCamera($('#kv'), K.facing); };
  try {
    loadBase().then(() => loadMonth(ymOf(new Date()), true)).catch(() => { });   // latest staff & faces from other devices
    const fp = FACE.load(t => kStatus(t, '', '', true)); K.stream = await startCamera($('#kv'), K.facing); await fp;
    kStatus('Camera ke saamne aaiye', '', '', true);
    kioskLoop();
  } catch (e) { kStatus(e.message || String(e), '', '', true); }
}
// cls: '' red (waiting / problem), 'ok' green, 'warn' orange. A result stays 2.5 s unless a new person comes.
function kStatus(msg, sub = '', cls = '', force = false) {
  if (!K) return;
  if (!force && Date.now() < K.holdUntil) return;
  const st = $('#kst'); if (!st) return;
  st.className = 'kst ' + cls;
  if ($('#kmsg').textContent !== msg) $('#kmsg').textContent = msg;
  if ($('#ksub').textContent !== sub) $('#ksub').textContent = sub;
}
function setFrame(ok) { const f = $('#kfr'); if (f && f.classList.contains('ok') !== ok) f.classList.toggle('ok', ok); }
function sameBox(a, b) {
  if (!a || !b) return false;
  const d = Math.hypot((a.x + a.width / 2) - (b.x + b.width / 2), (a.y + a.height / 2) - (b.y + b.height / 2));
  const r = b.width / a.width; return d < a.width * 0.8 && r > 0.6 && r < 1.6;
}
// Eye openness history for the face in front: a close-then-open = blink (a photo never blinks)
function blinkUpdate(T, ear) {
  if (ear == null) return;
  const drop = +S.settings.blinkDrop || 0.8;
  const base = T.ears.length ? Math.max(...T.ears.slice(-8)) : ear;
  if (!T.closed) { if (T.ears.length >= 3 && ear < base * drop) T.closed = true; else { T.ears.push(ear); if (T.ears.length > 20) T.ears.shift(); } }
  else if (ear > base * Math.min(0.95, drop + 0.1)) { T.closed = false; T.blinkAt = Date.now(); }
}
async function kioskLoop() {
  const v = $('#kv'), c = $('#kc');
  // a short miss (one bad frame) must not throw away progress: wait for a few in a row before resetting
  const glitch = (msg, box) => {
    K.miss = (K.miss || 0) + 1;
    if (K.miss < 5) return;
    K.cand = null; if (!box) K.track = null;
    drawBox(c, v, box || null, '#ef4444'); setFrame(false); kStatus(lowLight(v) ? 'Roshni kam hai (Low light)' : msg);
  };
  K.seen = Date.now();
  while (K && K.run) {
    if (v.readyState < 2 || Date.now() < K.pauseUntil) { await sleep(80); continue; }
    const idle = Date.now() - K.seen > 60000;            // nobody for a minute: dim the screen, check less often
    $('#kdim')?.classList.toggle('on', idle);
    const fast = !!(K.cand && K.cand.confirmed);
    let r = null; try { r = await FACE.detect(v); } catch (e) { console.warn(e); }
    if (!K || !K.run) break;
    const vw = v.videoWidth, vh = v.videoHeight, ew = v.clientWidth || vw, eh = v.clientHeight || vh;
    const sc = Math.max(ew / vw, eh / vh), visW = Math.min(vw, ew / sc), visH = Math.min(vh, eh / sc), x0 = (vw - visW) / 2, y0 = (vh - visH) / 2;
    if (!r) { kDebug('chehra nahi mila'); glitch('Camera ke saamne aaiye'); await sleep(idle ? 400 : 30); continue; }
    K.seen = Date.now();
    if (!sameBox(K.track?.box, r.box)) { K.track = { box: r.box, ears: [], closed: false, blinkAt: 0 }; K.cand = null; }
    const T = K.track; T.box = r.box; blinkUpdate(T, r.ear);
    const pct = r.box.width / visW * 100, cx = (r.box.x + r.box.width / 2 - x0) / visW, cy = (r.box.y + r.box.height / 2 - y0) / visH;
    const dbg = `size ${Math.round(pct)}% · aankh ${r.ear.toFixed(2)}`;
    if (pct < S.settings.minFacePct) { kDebug(dbg); glitch('Thoda paas aaiye', r.box); continue; }
    if (cx < 0.08 || cx > 0.92 || cy < 0.05 || cy > 0.95) { kDebug(dbg); glitch('Camera ke saamne aaiye', r.box); continue; }
    K.miss = 0;
    if (!fast) {
      try { r.desc = await FACE.describe(v, r); } catch (e) { console.warn(e); continue; }
      if (!K || !K.run) break;
      const m = FACE.match(r.desc);
      kDebug(dbg + ` · match ${m.emp ? m.emp.name : '—'} ${m.d != null ? m.d.toFixed(2) : ''}`);
      if (!m.emp) { K.cand = null; drawBox(c, v, r.box, '#ef4444'); setFrame(false); kStatus(lowLight(v) ? 'Roshni kam hai (Low light)' : m.unsure ? 'Seedha camera ki taraf dekhiye' : 'Chehra registered nahi hai'); continue; }
      if (K.cand?.emp.id === m.emp.id) K.cand.n++; else K.cand = { emp: m.emp, n: 1 };
      if (K.cand.n < 2) { drawBox(c, v, r.box, '#22c55e'); setFrame(true); continue; }
      K.cand.confirmed = true; K.cand.since = K.cand.since || Date.now();
    } else kDebug(dbg + ` · ${K.cand.emp.name}`);
    const emp = K.cand.emp;
    drawBox(c, v, r.box, '#22c55e'); setFrame(true);
    if (K.done[emp.id] && Date.now() - K.done[emp.id] < 60000) { K.cand.confirmed = false; continue; } // just marked, still standing in front
    if (S.settings.blinkOn && !(T.blinkAt && Date.now() - T.blinkAt < 4000)) {
      if (Date.now() - K.cand.since > 10000) { K.cand = null; K.track = null; kStatus('Aankh nahi jhapkayi — dobara saamne aaiye', '', '', true); continue; }
      kStatus(`${emp.name} — aankh jhapkaiye`, '', 'ok', true); continue;
    }
    K.done[emp.id] = Date.now(); K.cand = null;
    await kioskPunch(emp);
    drawBox(c, v, null); setFrame(false);
  }
}
// average brightness of the camera picture (checked at most once a second)
function lowLight(v) {
  const now = Date.now();
  if (K.llAt && now - K.llAt < 1000) return K.ll;
  K.llAt = now;
  try {
    const cv = K.llc || (K.llc = document.createElement('canvas')); cv.width = 32; cv.height = 24;
    const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, 32, 24);
    const d = x.getImageData(0, 0, 32, 24).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    K.ll = t / (d.length / 4) < 55;
  } catch { K.ll = false; }
  return K.ll;
}
// success card like the old machine: photo, name (code), time — stays 2 s
function showCard(emp, time, line, cls) {
  const el = $('#kcard'); if (!el) return;
  el.innerHTML = `<div class="band"></div>${emp.photo ? `<img src="${esc(emp.photo)}" alt="">` : `<div class="ph">${esc(initials(emp.name))}</div>`}
    <div class="nm">${esc(emp.name)}${emp.code ? ` (${esc(emp.code)})` : ''}</div><div class="tm">Marked Attendance At ${t12(time.slice(0, 5))}</div>
    <div class="ln ${cls}">${esc(line)}</div>`;
  el.className = 'on'; K.el.classList.add('card'); clearTimeout(K.cardH); K.cardH = setTimeout(() => { if ($('#kcard')) $('#kcard').className = ''; K?.el.classList.remove('card'); }, 2200);
  K.pauseUntil = Date.now() + 2200;
}
// small line on the camera for checking: face size, eye openness, match distance (Settings > Test mode)
function kDebug(t) { const d = $('#kdbg'); if (d && S.settings.kioskDebug && d.textContent !== t) d.textContent = t; }
async function kioskPunch(emp) {
  const n = new Date(), date = ymd(n), m = date.slice(0, 7), time = `${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`;
  const M = await loadMonth(m), st = S.settings;
  const todays = M.punches.filter(p => p.empId === emp.id && p.date === date).sort((a, b) => a.time < b.time ? -1 : 1);
  const lastP = todays[todays.length - 1];
  K.holdUntil = 0;
  if (lastP && toMin(time) - toMin(lastP.time) < st.cooldownMins) {
    beep(false); kStatus(`${emp.name}, aapki attendance pehle hi lag chuki hai`, `${lastP.kind || ''} ${t12(lastP.time.slice(0, 5))}`, 'warn', true); K.holdUntil = Date.now() + 2500;
    showCard(emp, lastP.time, 'Attendance pehle hi lag chuki hai', 'warn'); return;
  }
  const kind = todays.length ? 'OUT' : 'IN';
  const p = { id: uid(), empId: emp.id, empName: emp.name, date, month: m, time, src: 'face', kind };
  M.punches.push({ ...p });
  store.put('punches', p).catch(e => kStatus('Save error: ' + e.message, '', '', true));
  const offDay = st.weeklyOff.includes(n.getDay()) || (st.holidays || []).includes(date);
  const lateM = kind === 'IN' && !offDay ? toMin(time) - toMin(st.start) : 0;
  const earlyM = kind === 'OUT' && !offDay ? toMin(st.end) - toMin(time) : 0;
  let msg, cls = 'ok', vk, mins = 0;
  if (kind === 'IN') {
    if (offDay) { msg = `${emp.name}, aapki attendance lag gayi hai`; vk = 'in'; }
    else if (lateM > 0 && lateM >= (+st.voiceLateMin || 5)) { msg = `${emp.name}, aap aaj ${minText(lateM)} late hain`; cls = 'warn'; vk = 'late'; mins = lateM; }
    else { msg = `${emp.name}, aap on time hain`; vk = 'ontime'; }
  } else {
    if (earlyM > 0 && earlyM >= (+st.voiceEarlyMin || 1)) { msg = `${emp.name}, aap ${minText(earlyM)} jaldi ja rahe hain`; cls = 'warn'; vk = 'early'; mins = earlyM; }
    else { msg = `${emp.name}, aapka OUT lag gaya. Dhanyavaad`; vk = 'out'; }
  }
  kStatus(msg + (cls === 'ok' ? ' ✓' : ''), `${kind} · ${t12(time.slice(0, 5))}`, cls, true);
  K.holdUntil = Date.now() + 2500;
  showCard(emp, time, `${kind} · ` + msg.replace(emp.name + ', ', ''), cls);
  beep(true);
  if (vk === 'late' || vk === 'early' || st.voiceAll) speak(emp.name, vk, mins);
}
const minText = m => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} ghanta${r ? ` ${r} minute` : ''}` : `${r} minute`; };
// Speaks in Hindi if the device has a Hindi voice, otherwise Hinglish in an Indian English voice
function speak(name, kind, mins, force) {
  const st = S.settings, syn = window.speechSynthesis;
  if (!syn || (!st.voiceOn && !force)) return;
  const vs = syn.getVoices(), hi = vs.find(v => /^hi/i.test(v.lang)), en = vs.find(v => /en[-_]IN/i.test(v.lang));
  const h = Math.floor((mins || 0) / 60), r = (mins || 0) % 60;
  let text;
  if (hi) {
    const t = h ? `${h} घंटे${r ? ` ${r} मिनट` : ''}` : `${r} मिनट`;
    text = { late: `${name}, आप आज ${t} लेट हैं।`, early: `${name}, आप ${t} जल्दी जा रहे हैं।`, ontime: `${name}, आप समय पर हैं।`, in: `${name}, आपकी हाज़िरी लग गई है।`, out: `${name}, आपका आउट लग गया, धन्यवाद।` }[kind];
  } else {
    const t = minText(mins || 0);
    text = { late: `${name}, aap aaj ${t} late hain.`, early: `${name}, aap ${t} jaldi ja rahe hain.`, ontime: `${name}, aap on time hain.`, in: `${name}, aapki attendance lag gayi hai.`, out: `${name}, aapka out lag gaya, dhanyavaad.` }[kind];
  }
  try { const u = new SpeechSynthesisUtterance(text); if (hi || en) u.voice = hi || en; u.lang = hi ? 'hi-IN' : 'en-IN'; u.rate = 1.05; syn.cancel(); setTimeout(() => syn.speak(u), 120); } catch { }
  return text;
}
function beep(ok = true) { try { const a = K.audio, o = a.createOscillator(), g = a.createGain(); o.frequency.value = ok ? 880 : 300; g.gain.value = .15; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + (ok ? .15 : .3)); } catch { } }
async function closeKiosk() {
  const pw = await ask('Admin view ke liye password daalein', { input: 'password', okText: 'Kholein' });
  if (pw === null) return;
  if (await passToken(pw) !== SESSION.token) return toast('Galat password');
  K.run = false; stopCamera(K.stream); try { K.audio?.close(); } catch { }
  CFG.kiosk = false; saveCfg();
  K.el.remove(); K = null;
  try { if (document.fullscreenElement) await document.exitFullscreen(); } catch { }
  go();
}

/* ---------- REGISTER (month grid) ---------- */
async function pgRegister() {
  const m = UI.month, M = await loadMonth(m), [y, mo] = m.split('-').map(Number), dim = new Date(y, mo, 0).getDate();
  const emps = S.emps.filter(e => (e.active !== false || (e.leftDate || '') >= m + '-01') && inCo(e)).sort((a, b) => a.name.localeCompare(b.name));
  const head = Array.from({ length: dim }, (_, i) => { const d = new Date(y, mo - 1, i + 1); return `<th style="${S.settings.weeklyOff.includes(d.getDay()) ? 'color:var(--bad)' : ''}">${i + 1}<br><span style="font-weight:400">${DAYS[d.getDay()][0]}</span></th>`; }).join('');
  const rows = emps.map(e => {
    const c = monthCalc(e, m);
    return `<tr><td class="nmc"><b>${esc(e.name)}</b>${e.code ? ` <span class="mute">${esc(e.code)}</span>` : ''}<br><span class="mute">P ${c.P} · A ${c.A} · HD ${c.HD}</span></td>${c.days.map(d => `<td class="c ${d.code} ${d.late ? 'lt' : ''}" title="${d.inT ? 'In ' + d.inT : ''}${d.outT ? ' Out ' + d.outT : ''}${d.late ? ' Late ' + d.late + 'm' : ''}" onclick="editDay('${e.id}','${d.date}')">${d.code === 'NM' ? '·' : (d.code || '')}</td>`).join('')}</tr>`;
  }).join('');
  $('#main').innerHTML = `<div class="top"><div><h1>Attendance register</h1><div class="mute">Kisi bhi khane par click karke status ya time badlein</div></div>${monthPicker()}</div>
    <div class="legend">${['P', 'A', 'HD', 'L', 'WO', 'H'].map(k => `<span><span class="tag ${k}">${k}</span> ${CODE_NAME[k]}</span>`).join('')}<span><span class="tag late">▁</span> Late</span></div>
    <div class="card scroll" style="padding:0"><table class="reg"><thead><tr><th class="nmc">Staff</th>${head}</tr></thead><tbody>${rows || `<tr><td class="nmc">Koi staff nahi</td></tr>`}</tbody></table></div>`;
}
async function editDay(empId, date) {
  const e = empById(empId), M = await loadMonth(date.slice(0, 7)), d = dayInfo(e, date, M);
  const ov = d.ov || {};
  const phs = await Promise.all(d.punches.map(async p => ({ p, url: p.photo ? await store.photoUrl(p.photo) : '' })));
  openDlg(`${e.name} · ${new Date(date + 'T00:00').getDate()} ${monthName(date.slice(0, 7))}`, `
    <p style="margin-top:0">Abhi: <span class="tag ${d.code}">${CODE_NAME[d.code] || '—'}</span> ${d.worked ? `· Kaam ${hm(d.worked)}` : ''} ${d.late ? `· Late ${d.late}m` : ''} ${d.early ? `· Jaldi gaye ${d.early}m` : ''} ${d.ot ? `· OT ${hm(d.ot)}` : ''}${d.missingOut ? ' · <b style="color:var(--warn)">Out punch missing</b>' : ''}</p>
    <div class="grid2"><div><label>Status</label><select id="ds"><option value="">Auto (punch se)</option>${['P', 'A', 'HD', 'L', 'WO', 'H'].map(k => `<option value="${k}" ${ov.status === k ? 'selected' : ''}>${CODE_NAME[k]}</option>`).join('')}</select></div>
    <div><label>Note</label><input id="dn" value="${esc(ov.note || '')}"></div>
    <div><label>In time (manual)</label><input id="di" type="time" value="${esc(ov.in || '')}"></div><div><label>Out time (manual)</label><input id="do" type="time" value="${esc(ov.out || '')}"></div></div>
    <p class="small mute">Khali chhodne par punch ka time use hoga.</p>
    <div class="row"><button class="btn p" id="dsave">Save</button>${d.ov ? '<button class="btn" id="dauto">Manual hatayein</button>' : ''}</div>
    <h3 style="margin-top:20px">Punches</h3>
    ${phs.length ? `<table><tbody>${phs.map(({ p, url }) => `<tr><td>${t12(p.time.slice(0, 5))}</td><td>${p.src === 'face' ? 'Face' : 'Manual'}</td><td>${url ? (url.startsWith('data:') ? `<img src="${esc(url)}" style="width:64px;border-radius:6px" alt="">` : `<a href="${esc(url)}" target="_blank" rel="noopener">Photo</a>`) : ''}</td><td class="num"><button class="btn sm d" onclick="delPunch('${p.id}','${empId}','${date}')">Hatayein</button></td></tr>`).join('')}</tbody></table>` : '<p class="mute small">Koi punch nahi</p>'}
    <button class="btn sm" style="margin-top:8px" onclick="addManualPunch('${empId}','${date}')">+ Punch jodein</button>`);
  const save = async clear => {
    const id = empId + '_' + date;
    const o = { id, empId, date, month: date.slice(0, 7), status: $('#ds').value, in: $('#di').value, out: $('#do').value, note: $('#dn').value.trim() };
    M.days = M.days.filter(x => x.id !== id);
    if (clear || (!o.status && !o.in && !o.out && !o.note)) await store.del('days', id);
    else { await store.put('days', o); M.days.push(o); }
    closeDlg(); go();
  };
  $('#dsave').onclick = () => save(false);
  if ($('#dauto')) $('#dauto').onclick = () => save(true);
}
async function delPunch(id, empId, date) {
  if (!await ask('Ye punch hata dein?', { danger: true, okText: 'Hatayein' })) return;
  const M = await loadMonth(date.slice(0, 7)); M.punches = M.punches.filter(p => p.id !== id); await store.del('punches', id); editDay(empId, date); go();
}
async function addManualPunch(empId, date) {
  const t = await ask('Time daalein (jaise 09:35 ya 18:40)', { input: 'time', okText: 'Jodein' });
  if (!t) return;
  const M = await loadMonth(date.slice(0, 7)), e = empById(empId);
  const p = { id: uid(), empId, empName: e.name, date, month: date.slice(0, 7), time: t.length === 5 ? t + ':00' : t, src: 'manual' };
  M.punches.push(p); await store.put('punches', p); editDay(empId, date); go();
}

/* ---------- ADVANCE / FINE / BONUS / PAYMENT ---------- */
const LTYPE = { advance: 'Advance', fine: 'Fine', bonus: 'Bonus', payment: 'Salary payment' };
async function pgMoney() {
  const m = UI.month, list = S.ledger.filter(x => x.month === m && inCo(empById(x.empId))).sort((a, b) => b.date.localeCompare(a.date));
  const tot = t => list.filter(x => x.type === t).reduce((s, x) => s + (+x.amount || 0), 0);
  const today = ymd(new Date()), defDate = today.startsWith(m) ? today : m + '-01';
  $('#main').innerHTML = `<div class="top"><div><h1>Advance, fine &amp; payment</h1><div class="mute">Ye sab ${monthName(m)} ki salary me jud/kat jayega</div></div>${monthPicker()}</div>
    <div class="stats"><div class="stat warn"><b>${money(tot('advance'))}</b><span>Advance diya</span></div><div class="stat bad"><b>${money(tot('fine'))}</b><span>Fine</span></div><div class="stat ok"><b>${money(tot('bonus'))}</b><span>Bonus</span></div><div class="stat"><b>${money(tot('payment'))}</b><span>Salary paid</span></div></div>
    <form class="card" id="lf2" style="margin-bottom:16px"><div class="grid2">
      <div><label>Staff</label><select id="le" required>${activeEmps().filter(inCo).map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select></div>
      <div><label>Type</label><select id="lt">${Object.entries(LTYPE).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div><label>Amount ₹</label><input id="la" type="number" min="1" inputmode="numeric" required></div>
      <div><label>Date</label><input id="ld" type="date" value="${defDate}" required></div>
      <div id="lsmw" hidden><label>Kis mahine ki salary</label><input id="lsm" type="month"></div></div>
      <label>Note</label><input id="ln" placeholder="jaise: ghar ke liye advance">
      <button class="btn p" style="margin-top:12px">+ Entry jodein</button></form>
    <div class="card scroll" style="padding:6px 12px"><table class="stack"><thead><tr><th>Date</th><th>Staff</th><th>Type</th><th class="num">Amount</th><th>Note</th><th></th></tr></thead><tbody>
    ${list.map(x => `<tr><td data-l="Date">${fmtDate(x.date)}</td><td data-l="Staff">${esc(empById(x.empId)?.name || '—')}</td><td data-l="Type"><span class="tag ${x.type === 'bonus' ? 'P' : x.type === 'fine' ? 'A' : x.type === 'advance' ? 'HD' : ''}">${LTYPE[x.type]}</span></td><td class="num" data-l="Amount">${money(x.amount)}</td><td data-l="Note">${esc(x.note || '')}</td><td class="num"><button class="btn sm d" onclick="delLedger('${x.id}')">Hatayein</button></td></tr>`).join('') || '<tr><td colspan="6" class="mute">Is mahine koi entry nahi</td></tr>'}</tbody></table></div>`;
  // salary paid up to payDay of a month is for the previous month
  const syncSM = () => { const pay = $('#lt').value === 'payment'; $('#lsmw').hidden = !pay; if (pay && !$('#lsm').dataset.touched) { const d = $('#ld').value; if (d) $('#lsm').value = +d.slice(8) <= (+S.settings.payDay || 10) + 5 ? prevMonth(d.slice(0, 7)) : d.slice(0, 7); } };
  $('#lt').onchange = syncSM; $('#ld').onchange = syncSM; $('#lsm').oninput = () => $('#lsm').dataset.touched = 1;
  $('#lf2').onsubmit = async ev => {
    ev.preventDefault();
    const date = $('#ld').value, type = $('#lt').value;
    const month = type === 'payment' && $('#lsm').value ? $('#lsm').value : date.slice(0, 7);
    const o = { id: uid(), empId: $('#le').value, type, amount: +$('#la').value, date, month, note: $('#ln').value.trim() };
    if (!o.empId) return toast('Pehle staff add karein');
    await store.put('ledger', o); S.ledger.push(o); UI.month = o.month; toast('Entry jud gayi'); go();
  };
}
async function delLedger(id) { if (!await ask('Ye entry hata dein?', { danger: true, okText: 'Hatayein' })) return; await store.del('ledger', id); S.ledger = S.ledger.filter(x => x.id !== id); go(); }

/* ---------- SALARY ---------- */
async function pgSalary() {
  const m = UI.month; await loadMonth(m);
  const emps = S.emps.filter(e => (e.active !== false || (e.leftDate || '') >= m + '-01') && inCo(e)).sort((a, b) => a.name.localeCompare(b.name));
  const rows = emps.map(e => ({ e, c: monthCalc(e, m) }));
  const T = k => rows.reduce((s, r) => s + r.c[k], 0);
  const tillToday = m === ymOf(new Date());
  $('#main').innerHTML = `<div class="top"><div><h1>Salary · ${monthName(m)}</h1>${UI.co ? `<div style="font-weight:700">${esc(UI.co)}</div>` : ''}<div class="mute">${tillToday ? 'Aaj tak ka hisaab (mahina abhi chal raha hai)' : 'Poore mahine ka hisaab'} · Salary dene ki date: <b>${fmtDate(ymd(payDate(m)))} ${payDate(m).getFullYear()}</b></div></div><div class="row">${monthPicker()}<button class="btn p" onclick="monthReport()">Monthly report</button><button class="btn" onclick="salaryCSV()">Excel (CSV)</button></div></div>
    <div class="stats"><div class="stat"><b>${money(T('net'))}</b><span>Kul banti salary</span></div><div class="stat ok"><b>${money(T('paid'))}</b><span>De diya</span></div><div class="stat bad"><b>${money(T('balance'))}</b><span>Baaki dena hai</span></div><div class="stat warn"><b>${money(T('otAmt'))}</b><span>Overtime</span></div></div>
    <div class="card scroll" style="padding:6px 12px"><table class="stack"><thead><tr><th>Staff</th><th class="num">Din</th><th class="num">Kamaya</th><th class="num">OT</th><th class="num">Bonus</th><th class="num">Late/jaldi</th><th class="num">Fine</th><th class="num">Advance</th><th class="num">Net</th><th class="num">Paid</th><th class="num">Baaki</th><th></th></tr></thead><tbody>
    ${rows.map(({ e, c }) => `<tr><td data-l="Staff"><b>${esc(e.name)}</b>${e.code ? ` <span class="mute">${esc(e.code)}</span>` : ''}</td><td class="num" data-l="Din">${r2(c.payable)}</td><td class="num" data-l="Kamaya">${money(c.earned)}</td><td class="num" data-l="OT">${c.otAmt ? money(c.otAmt) : ''}</td><td class="num" data-l="Bonus">${c.bonus ? money(c.bonus) : ''}</td><td class="num" data-l="Late/jaldi">${c.lateAmt + c.earlyAmt ? '−' + money(c.lateAmt + c.earlyAmt) : ''}</td><td class="num" data-l="Fine">${c.fine ? '−' + money(c.fine) : ''}</td><td class="num" data-l="Advance">${c.advance ? '−' + money(c.advance) : ''}</td><td class="num" data-l="Net"><b>${money(c.net)}</b></td><td class="num" data-l="Paid">${c.paid ? money(c.paid) : ''}</td><td class="num" data-l="Baaki" style="color:${c.balance > 0.5 ? 'var(--bad)' : 'var(--ok)'};font-weight:700">${money(c.balance)}</td><td class="num"><button class="btn sm" onclick="slip('${e.id}')">Slip</button></td></tr>`).join('') || '<tr><td colspan="12" class="mute">Koi staff nahi</td></tr>'}</tbody></table></div>
    <p class="small mute">Din = payable days (present + half day ½ + paid leave + paid week off/holiday${S.settings.offWorkExtra ? ' + week off par kaam ka extra din' : ''}). Rules Settings me badal sakte hain.</p>`;
}
function salaryCSV() {
  const m = UI.month, q = v => `"${String(v).replace(/"/g, '""')}"`;
  const head = ['Company', 'Code', 'Name', 'Designation', 'Salary', 'Type', 'Present', 'Half day', 'Absent', 'Paid leave', 'Week off', 'Holiday', 'Payable days', 'Late days', 'Late mins', 'OT hours', 'Earned', 'OT pay', 'Bonus', 'Late cut', 'Early cut', 'Fine', 'Advance', 'Net', 'Paid', 'Balance'];
  const lines = S.emps.filter(e => (e.active !== false || (e.leftDate || '') >= m + '-01') && inCo(e)).map(e => {
    const c = monthCalc(e, m);
    return [empCo(e), e.code || '', e.name, e.designation || '', e.salary, e.salaryType, c.P, c.HD, c.A, c.L, c.WO, c.H, r2(c.payable), c.lateDays, c.lateMins, r2(c.otMins / 60), Math.round(c.earned), Math.round(c.otAmt), c.bonus, Math.round(c.lateAmt), Math.round(c.earlyAmt), c.fine, c.advance, Math.round(c.net), c.paid, Math.round(c.balance)].map(q).join(',');
  });
  download(`Salary_${m}${UI.co ? '_' + UI.co.replace(/[^A-Za-z0-9]+/g, '_') : ''}.csv`, '\ufeff' + [head.map(q).join(','), ...lines].join('\n'));
}
function slip(id) {
  const e = empById(id), m = UI.month, c = monthCalc(e, m), st = S.settings;
  const line = (a, b, cls = '') => `<tr><td>${a}</td><td class="num ${cls}">${b}</td></tr>`;
  const wa = `*${empCo(e)}*\nSalary slip – ${monthName(m)}\n${e.name}\n\nPayable days: ${r2(c.payable)}\nEarned: ${money(c.earned)}\nOvertime: ${money(c.otAmt)}\nBonus: ${money(c.bonus)}\nLate/early cut: -${money(c.lateAmt + c.earlyAmt)}\nFine: -${money(c.fine)}\nAdvance: -${money(c.advance)}\n*Net salary: ${money(c.net)}*\nPaid: ${money(c.paid)}\nBalance: ${money(c.balance)}`;
  const phone = (e.phone || '').replace(/\D/g, '').slice(-10);
  openDlg('Salary slip', `<div id="slipPrint" class="slip"><h2>${esc(empCo(e))}</h2><p class="mute" style="margin:2px 0 12px">Salary slip · ${monthName(m)} · Salary date ${fmtDate(ymd(payDate(m)))} ${payDate(m).getFullYear()}</p>
    <div class="grid2"><div><b>${esc(e.name)}</b>${e.code ? ` (${esc(e.code)})` : ''}<div class="small mute">${esc(e.designation || '')}</div></div><div class="small">Salary: ${money(e.salary)} ${e.salaryType === 'daily' ? '/ din' : '/ mahina'}<br>Per din: ${money(c.perDay)} · Per ghanta: ${money(c.hourly)}</div></div>
    <table style="margin-top:12px"><tbody>
    ${line('Present', c.P)}${line('Half day', c.HD)}${line('Absent', c.A)}${line('Paid leave', c.L)}${line('Week off / holiday', c.WO + c.H)}${c.offWorked ? line('Week off par kaam', c.offWorked) : ''}${line('<b>Payable days</b>', `<b>${r2(c.payable)}</b>`)}
    ${line('Late (din / minute)', `${c.lateDays} / ${c.lateMins}`)}${line('Overtime', hm(c.otMins))}
    ${line('Kamaya (days × per din)', money(c.earned))}${line('Overtime pay', '+' + money(c.otAmt))}${line('Bonus', '+' + money(c.bonus))}
    ${line('Late cut', '−' + money(c.lateAmt))}${line('Jaldi jaane ka cut', '−' + money(c.earlyAmt))}${line('Fine', '−' + money(c.fine))}${line('Advance', '−' + money(c.advance))}
    ${line('<b>Net salary</b>', `<b>${money(c.net)}</b>`)}${line('Paid', money(c.paid))}${line('<b>Baaki</b>', `<b>${money(c.balance)}</b>`)}
    </tbody></table></div>
    <div class="row noprint" style="margin-top:14px"><button class="btn p" onclick="window.print()">Print / PDF</button>
    <a class="btn" target="_blank" rel="noopener" href="https://wa.me/${phone ? '91' + phone : ''}?text=${encodeURIComponent(wa)}">WhatsApp par bhejein</a>
    ${c.balance > 0.5 ? `<button class="btn" onclick="markPaid('${id}',${Math.round(c.balance)})">Baaki ${money(c.balance)} paid mark karein</button>` : ''}</div>`);
}
async function monthReport() {
  const m = UI.month, st = S.settings; await loadMonth(m);
  const emps = S.emps.filter(e => (e.active !== false || (e.leftDate || '') >= m + '-01') && inCo(e)).sort((a, b) => a.name.localeCompare(b.name));
  const rows = emps.map(e => ({ e, c: monthCalc(e, m) }));
  const T = k => rows.reduce((s, r) => s + r.c[k], 0);
  const pd = payDate(m), pending = rows.filter(r => r.c.balance > 0.5);
  const top = (k, label, unit) => { const r = [...rows].filter(x => x.c[k] > 0).sort((a, b) => b.c[k] - a.c[k]).slice(0, 3); return r.length ? `<p><b>${label}:</b> ${r.map(x => `${esc(x.e.name)} (${unit(x.c)})`).join(', ')}</p>` : ''; };
  const multi = !UI.co && companies().length > 1;
  const coRows = multi ? companies().map(co => { const rs = rows.filter(r => empCo(r.e) === co); const t = k => rs.reduce((s, r) => s + r.c[k], 0); return `<tr><td><b>${esc(co)}</b></td><td class="num">${rs.length}</td><td class="num">${t('P')}</td><td class="num">${t('A')}</td><td class="num">${r2(t('otMins') / 60)}</td><td class="num">${money(t('net'))}</td><td class="num">${money(t('paid'))}</td><td class="num">${money(t('balance'))}</td></tr>`; }).join('') : '';
  openDlg('Monthly report', `<div id="slipPrint" class="slip"><h2>${esc(UI.co || (multi ? companies().join(' + ') : st.company))}</h2>
    <p class="mute" style="margin:2px 0 12px">Monthly report · ${monthName(m)}${m === ymOf(new Date()) ? ' (aaj tak)' : ''} · Salary date ${fmtDate(ymd(pd))} ${pd.getFullYear()}</p>
    <div class="stats"><div class="stat"><b>${emps.length}</b><span>Staff</span></div><div class="stat"><b>${money(T('net'))}</b><span>Kul salary</span></div><div class="stat ok"><b>${money(T('paid'))}</b><span>De diya</span></div><div class="stat bad"><b>${money(T('balance'))}</b><span>Baaki</span></div>
    <div class="stat warn"><b>${r2(T('otMins') / 60)} h</b><span>Overtime (${money(T('otAmt'))})</span></div><div class="stat warn"><b>${T('lateDays')}</b><span>Late din</span></div><div class="stat bad"><b>${T('A')}</b><span>Absent din</span></div><div class="stat"><b>${money(T('advance'))}</b><span>Advance kata</span></div></div>
    ${top('A', 'Sabse zyada absent', c => c.A + ' din')}${top('lateDays', 'Sabse zyada late', c => c.lateDays + ' din')}${top('otMins', 'Sabse zyada overtime', c => hm(c.otMins))}
    ${pending.length ? `<p><b>Salary baaki (${fmtDate(ymd(pd))} tak deni hai):</b> ${pending.map(r => `${esc(r.e.name)} ${money(r.c.balance)}`).join(', ')}</p>` : '<p><b>Sabki salary de di gayi hai ✓</b></p>'}
    ${multi ? `<h3 style="margin-top:14px">Company-wise</h3><div class="scroll"><table><thead><tr><th>Company</th><th class="num">Staff</th><th class="num">P</th><th class="num">A</th><th class="num">OT h</th><th class="num">Net</th><th class="num">Paid</th><th class="num">Baaki</th></tr></thead><tbody>${coRows}</tbody></table></div><h3 style="margin-top:14px">Staff-wise</h3>` : ''}
    <div class="scroll"><table><thead><tr><th>Staff</th>${multi ? '<th>Company</th>' : ''}<th class="num">P</th><th class="num">HD</th><th class="num">A</th><th class="num">L</th><th class="num">Late</th><th class="num">OT h</th><th class="num">Din</th><th class="num">Net</th><th class="num">Paid</th><th class="num">Baaki</th></tr></thead><tbody>
    ${rows.map(({ e, c }) => `<tr><td>${esc(e.name)}</td>${multi ? `<td>${esc(empCo(e))}</td>` : ''}<td class="num">${c.P}</td><td class="num">${c.HD}</td><td class="num">${c.A}</td><td class="num">${c.L}</td><td class="num">${c.lateDays}</td><td class="num">${r2(c.otMins / 60)}</td><td class="num">${r2(c.payable)}</td><td class="num">${money(c.net)}</td><td class="num">${money(c.paid)}</td><td class="num">${money(c.balance)}</td></tr>`).join('')}
    <tr style="font-weight:800"><td>Total</td>${multi ? '<td></td>' : ''}<td class="num">${T('P')}</td><td class="num">${T('HD')}</td><td class="num">${T('A')}</td><td class="num">${T('L')}</td><td class="num">${T('lateDays')}</td><td class="num">${r2(T('otMins') / 60)}</td><td class="num">${r2(T('payable'))}</td><td class="num">${money(T('net'))}</td><td class="num">${money(T('paid'))}</td><td class="num">${money(T('balance'))}</td></tr></tbody></table></div></div>
    <div class="row noprint" style="margin-top:14px"><button class="btn p" onclick="window.print()">Print / PDF</button><button class="btn" onclick="salaryCSV()">Excel (CSV)</button></div>`, true);
}
async function markPaid(id, amt) {
  const date = ymd(new Date());
  const o = { id: uid(), empId: id, type: 'payment', amount: amt, date, month: UI.month, note: 'Salary paid' };
  await store.put('ledger', o); S.ledger.push(o); toast('Payment jud gayi'); slip(id); go();
}

/* ---------- SETTINGS ---------- */
async function pgSettings() {
  const s = S.settings;
  const chk = (id, v, t) => `<label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="${id}" style="width:auto" ${v ? 'checked' : ''}> ${t}</label>`;
  $('#main').innerHTML = `<div class="top"><h1>Settings</h1></div>
  <form id="sf" class="card" style="margin-bottom:16px"><h3>Office time &amp; rules</h3><div class="grid2">
    <div><label>Kiosk / app par naam</label><input id="s_company" value="${esc(s.company)}"></div>
    <div><label>Companies (har line me ek naam)</label><textarea id="s_companies" rows="2" placeholder="Shiglo Tech Pvt Ltd&#10;Doosri company ka naam">${esc((s.companies || []).join('\n'))}</textarea></div>
    <div><label>Office start</label><input id="s_start" type="time" value="${s.start}"></div>
    <div><label>Office end</label><input id="s_end" type="time" value="${s.end}"></div>
    <div><label>Din ke kaam ke ghante (salary ke liye)</label><input id="s_workHours" type="number" step="0.5" value="${s.workHours}"></div>
    <div><label>Break minute (lunch + tea)</label><input id="s_breakMins" type="number" value="${s.breakMins}"></div>
    <div><label>Late ki chhoot (minute)</label><input id="s_grace" type="number" value="${s.grace}"></div>
    <div><label>Half day agar kaam kam ho (ghante)</label><input id="s_halfDayHours" type="number" step="0.5" value="${s.halfDayHours}"></div>
    <div><label>Overtime kam se kam (minute)</label><input id="s_otMin" type="number" value="${s.otMin}"></div>
    <div><label>Overtime rate (× per ghanta)</label><input id="s_otRate" type="number" step="0.25" value="${s.otRate}"></div>
    <div><label>Late fine</label><select id="s_lateType"><option value="hourly">Jitne minute late, utna kaatein</option><option value="fixed" ${s.lateType === 'fixed' ? 'selected' : ''}>Har late par fixed ₹</option><option value="none" ${s.lateType === 'none' ? 'selected' : ''}>Late fine nahi</option></select></div>
    <div><label>Fixed late fine ₹</label><input id="s_lateFixed" type="number" value="${s.lateFixed}"></div>
    <div><label>Mahine me kitne late maaf</label><input id="s_lateFree" type="number" value="${s.lateFree}"></div>
    <div><label>Salary kis tarikh ko dete hain (agle mahine ki)</label><input id="s_payDay" type="number" min="1" max="28" value="${s.payDay}"></div>
    <div><label>Per din salary kaise</label><select id="s_basis"><option value="calendar">Mahine ke din (30/31) – week off paid</option><option value="30" ${s.basis === '30' ? 'selected' : ''}>Hamesha 30 din – week off paid</option><option value="working" ${s.basis === 'working' ? 'selected' : ''}>Sirf working din – week off unpaid</option></select></div>
    </div>
    ${chk('s_earlyCut', s.earlyCut, 'Jaldi jaane par paisa kaatein')}${chk('s_offWorkExtra', s.offWorkExtra, 'Week off / holiday par kaam = extra din ki salary')}
    <label>Weekly off</label><div class="row">${DAYS.map((d, i) => `<label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--ink)"><input type="checkbox" class="wo" value="${i}" style="width:auto" ${s.weeklyOff.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div>
    <label>Holidays (date, comma se alag — jaise 2026-01-26, 2026-03-04)</label><textarea id="s_holidays" rows="2">${esc((s.holidays || []).join(', '))}</textarea>
    <h3 style="margin-top:20px">Face scan</h3><div class="grid2">
    <div><label>Match strictness (0.40 strict – 0.60 loose)</label><input id="s_matchThreshold" type="number" step="0.01" min="0.3" max="0.7" value="${s.matchThreshold}"></div>
    <div><label>Dobara punch ka gap (minute)</label><input id="s_cooldownMins" type="number" value="${s.cooldownMins}"></div>
    <div><label>Chehra kitna paas ho (% screen, zyada = aur paas)</label><input id="s_minFacePct" type="number" value="${s.minFacePct}"></div></div>
    <h3 style="margin-top:20px">Awaaz (kiosk)</h3>
    ${chk('s_voiceOn', s.voiceOn, 'Late aane / jaldi jaane par bolkar bataye')}
    <div class="grid2"><div><label>Kitne minute late par bole</label><input id="s_voiceLateMin" type="number" min="1" value="${s.voiceLateMin}"></div>
    <div><label>Kitne minute jaldi jaane par bole</label><input id="s_voiceEarlyMin" type="number" min="1" value="${s.voiceEarlyMin}"></div></div>
    ${chk('s_voiceAll', s.voiceAll, 'On time aur OUT par bhi naam lekar bole ("Ramesh Kumar, aap on time hain")')}
    <button type="button" class="btn sm" onclick="speak('Ramesh Kumar','late',12,true)">Awaaz test karein</button>
    <h3 style="margin-top:20px">Blink check</h3>
    ${chk('s_kioskDebug', s.kioskDebug, 'Test mode: kiosk par chhote akshar me size / aankh / match dikhaye')}
    ${chk('s_blinkOn', s.blinkOn, 'Aankh jhapakne par hi attendance lage (dhimi, lekin photo se dhokha rukta hai) — default band')}
    <div class="grid2"><div><label>Blink sensitivity (0.70 sakht – 0.88 aasaan)</label><input id="s_blinkDrop" type="number" step="0.01" min="0.6" max="0.9" value="${s.blinkDrop}"></div></div>
    <button class="btn p" style="margin-top:14px">Settings save karein</button></form>

  <div class="card" style="margin-bottom:16px"><h3>Data kahan save ho raha hai</h3>
    <p>${remoteMode() ? `<b>Google Sheet</b> se connected — phone, laptop, kiosk sab same data dekhte hain. <span id="qbadge" class="small"></span>` : '<b>Sirf is device par</b> (browser me). Doosre phone/laptop par same data chahiye to Google Sheet connect karein.'}</p>
    <div class="row"><button class="btn" onclick="connectDialog()">${remoteMode() ? 'Connection badlein' : 'Google Sheet connect karein'}</button>
    ${remoteMode() ? '<button class="btn" onclick="pushLocal()">Is device ka purana data Sheet me bhejein</button>' : ''}</div></div>

  <div class="card" style="margin-bottom:16px"><h3>Password badlein</h3><div class="grid2"><div><label>Purana password</label><input id="p0" type="password"></div><div><label>Naya password</label><input id="p1" type="password"></div></div>
    <button class="btn" style="margin-top:12px" onclick="changePass()">Password badlein</button></div>

  <div class="card"><h3>Backup</h3><p class="small mute">Poora data ek file me download karein, ya backup file se wapas laayein.</p>
    <div class="row"><button class="btn" onclick="backup()">Backup download</button><label class="btn" style="margin:0;color:var(--ink)">Backup se restore<input type="file" accept=".json" hidden onchange="restore(this.files[0])"></label><button class="btn d" onclick="logout()">Logout</button></div></div>`;
  updateQueueBadge();
  $('#sf').onsubmit = async ev => {
    ev.preventDefault();
    const p = {};
    for (const k of ['company', 'start', 'end', 'lateType', 'basis']) p[k] = $('#s_' + k).value;
    for (const k of ['workHours', 'breakMins', 'grace', 'halfDayHours', 'otMin', 'otRate', 'lateFixed', 'lateFree', 'matchThreshold', 'cooldownMins', 'minFacePct', 'blinkDrop', 'payDay', 'voiceLateMin', 'voiceEarlyMin']) p[k] = +$('#s_' + k).value || 0;
    for (const k of ['earlyCut', 'offWorkExtra', 'blinkOn', 'voiceOn', 'voiceAll', 'kioskDebug']) p[k] = $('#s_' + k).checked;
    p.companies = $('#s_companies').value.split('\n').map(x => x.trim()).filter(Boolean);
    p.weeklyOff = [...document.querySelectorAll('.wo:checked')].map(x => +x.value);
    p.holidays = $('#s_holidays').value.split(/[\s,]+/).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x));
    p.matchThreshold = Math.min(0.7, Math.max(0.3, p.matchThreshold || 0.5));
    p.blinkDrop = Math.min(0.9, Math.max(0.6, p.blinkDrop || 0.8));
    await saveSettings(p); toast('Settings save ho gayi'); $('#side .brand').firstChild.textContent = p.company;
  };
}
async function changePass() {
  const t0 = await passToken($('#p0').value), p1 = $('#p1').value;
  if (t0 !== SESSION.token) return toast('Purana password galat hai');
  if (p1.length < 4) return toast('Naya password kam se kam 4 akshar');
  const t1 = await passToken(p1);
  if (remoteMode()) await RemoteStore.call({ action: 'passwd', newToken: t1 });
  else await LocalStore.put('meta', { id: 'auth', hash: t1 });
  SESSION.token = t1; RemoteStore.token = t1; if (CFG.token) { CFG.token = t1; saveCfg(); }
  toast('Password badal gaya. Doosre devices par naye password se login karein.', 4000); $('#p0').value = $('#p1').value = '';
}
async function backup() {
  const data = { app: 'shiglo-attendance', at: new Date().toISOString(), settings: S.settings, employees: S.emps, ledger: S.ledger, punches: [], days: [] };
  if (remoteMode()) { data.punches = await store.load('punches'); data.days = await store.load('days'); }
  else { data.punches = await LocalStore.load('punches'); data.days = await LocalStore.load('days'); }
  data.punches = data.punches.map(p => { const x = { ...p }; if (x.photo?.startsWith('local:')) delete x.photo; return x; });
  download(`Attendance_backup_${ymd(new Date())}.json`, JSON.stringify(data), 'application/json');
}
async function restore(file) {
  if (!file) return;
  let d; try { d = JSON.parse(await file.text()); } catch { return toast('File sahi nahi hai'); }
  if (d.app !== 'shiglo-attendance') return toast('Ye is app ka backup nahi hai');
  if (!await ask(`Backup (${(d.at || '').slice(0, 10)}) se data laayein? Same entries overwrite hongi.`, { okText: 'Restore' })) return;
  toast('Restore ho raha hai…', 20000);
  const put = remoteMode() ? (c, a) => RemoteStore.bulk(c, a) : (c, a) => LocalStore.bulk(c, a);
  await put('settings', [{ ...d.settings, id: 'main' }]);
  for (const c of ['employees', 'ledger', 'punches', 'days']) for (let i = 0; i < (d[c] || []).length; i += 200) await put(c, d[c].slice(i, i + 200));
  await loadBase(); await loadMonth(UI.month, true); toast('Restore ho gaya'); go();
}
async function pushLocal() {
  const n = (await Promise.all(['employees', 'punches', 'days', 'ledger'].map(c => LocalStore.load(c)))).reduce((s, a) => s + a.length, 0);
  if (!n) return toast('Is device par koi purana data nahi hai');
  if (!await ask(`Is device ke ${n} records Google Sheet me bhejein?`, { okText: 'Bhejein' })) return;
  toast('Bhej rahe hain…', 30000);
  const st = await LocalStore.get('settings', 'main'); if (st) await RemoteStore.bulk('settings', [st]);
  for (const c of ['employees', 'punches', 'days', 'ledger']) { const a = (await LocalStore.load(c)).map(x => { const y = { ...x }; if (y.photo?.startsWith('local:')) delete y.photo; return y; }); for (let i = 0; i < a.length; i += 200) await RemoteStore.bulk(c, a.slice(i, i + 200)); }
  await loadBase(); await loadMonth(UI.month, true); toast('Sab data Sheet me chala gaya ✓'); go();
}

boot();
