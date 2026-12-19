/* Shiglo Attendance — core: utils, storage, salary maths */
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ymOf = d => ymd(d).slice(0, 7);
const toMin = t => { if (!t) return null; const [a, b] = String(t).split(':'); return (+a) * 60 + (+b || 0); };
const hm = m => `${Math.floor(m / 60)}h ${pad(Math.round(m % 60))}m`;
const t12 = t => { if (!t) return ''; let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${pad(m)} ${ap}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const money = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const r2 = n => Math.round(n * 100) / 100;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = m => { const [y, mo] = m.split('-'); return `${MONTHS[+mo - 1]} ${y}`; };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

async function sha(s) {
  if (window.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return 'x' + h.toString(16);
}
const passToken = p => sha('shiglo-att::' + p);

/* ---------- defaults ---------- */
const DEFAULTS = {
  id: 'main',
  company: 'Shiglo Tech Pvt Ltd',
  start: '09:30', end: '18:30',     // office time
  workHours: 8,                     // counted hours per day
  breakMins: 60,                    // 30 lunch + 15 + 15 tea
  grace: 10,                        // late allowed (minutes)
  halfDayHours: 4,                  // less than this = half day
  otMin: 30,                        // OT counted only if >= this many minutes after end time
  otRate: 1,                        // OT pay multiplier on hourly rate
  lateType: 'hourly',               // none | hourly | fixed
  lateFixed: 50,
  lateFree: 0,                      // number of late days free per month
  earlyCut: true,                   // deduct early leaving
  weeklyOff: [0],                   // Sunday
  basis: 'calendar',                // calendar | 30 | working
  offWorkExtra: true,               // working on paid off day = extra day salary
  holidays: [],
  companies: [],                    // e.g. two companies; staff are tagged with one
  payDay: 10,                       // salary of a month is paid on this date of next month
  matchThreshold: 0.5,
  cooldownMins: 5,
  minFacePct: 12,                   // face width as % of the visible camera area (small = works from farther)
  blinkDrop: 0.8,                   // eye must close to 80% of normal openness to count as blink
  voiceOn: true,                    // speak when someone is late / leaving early
  voiceLateMin: 5,
  voiceEarlyMin: 1,
  voiceAll: true,                   // also speak 'on time' / OUT
  kioskDebug: false,
  blinkOn: false,                   // blink check off: fast like the old machine
  blinkCheck: true,                 // attendance only after an eye blink (stops photo-on-mobile cheating)
};

/* ---------- storage: local (IndexedDB) ---------- */
const COLLS = ['employees', 'punches', 'days', 'ledger', 'settings', 'photos', 'queue', 'meta'];
const LocalStore = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('shiglo-attendance', 1);
      r.onupgradeneeded = () => { for (const c of COLLS) if (!r.result.objectStoreNames.contains(c)) r.result.createObjectStore(c, { keyPath: 'id' }); };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  req(c, mode, fn) {
    return new Promise((res, rej) => { const q = fn(this.db.transaction(c, mode).objectStore(c)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  },
  async load(c, month) { const a = await this.req(c, 'readonly', s => s.getAll()); return month ? a.filter(x => x.month === month) : a; },
  get(c, id) { return this.req(c, 'readonly', s => s.get(id)); },
  async put(c, o) {
    o = { ...o };
    if (o._photo) { await this.req('photos', 'readwrite', s => s.put({ id: o.id, data: o._photo })); o.photo = 'local:' + o.id; delete o._photo; }
    await this.req(c, 'readwrite', s => s.put(o)); return o;
  },
  del(c, id) { return this.req(c, 'readwrite', s => s.delete(id)); },
  async bulk(c, objs) { for (const o of objs) await this.put(c, o); },
  async photoUrl(ref) { if (!ref) return ''; if (ref.startsWith('local:')) { const p = await this.get('photos', ref.slice(6)); return p?.data || ''; } return ''; },
};

/* ---------- storage: Google Sheet (Apps Script) ---------- */
const RemoteStore = {
  url: '', token: '',
  async call(body) {
    const r = await fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, token: this.token }) });
    let j; try { j = await r.json(); } catch { throw new Error('Server se sahi jawab nahi aaya. Script URL check karein.'); }
    if (!j.ok) { const e = new Error(j.error || 'Server error'); e.server = true; throw e; }
    return j.data;
  },
  load(c, month) { return this.call({ action: 'load', coll: c, month }); },
  put(c, o) { return this.call({ action: 'put', coll: c, obj: o }); },
  del(c, id) { return this.call({ action: 'del', coll: c, id }); },
  bulk(c, objs) { return this.call({ action: 'bulk', coll: c, objs }); },
  async photoUrl(ref) { if (ref?.startsWith('drive:')) return 'https://drive.google.com/file/d/' + ref.slice(6) + '/view'; return ''; },
};

/* ---------- device config ---------- */
const CFG = (() => { try { return JSON.parse(localStorage.getItem('att_cfg') || '{}'); } catch { return {}; } })();
const saveCfg = () => { try { localStorage.setItem('att_cfg', JSON.stringify(CFG)); } catch { } };
const remoteMode = () => CFG.mode === 'sheet' && !!CFG.url;

/* store facade: remote with offline queue, or local */
const store = {
  async load(c, month) {
    if (!remoteMode()) return LocalStore.load(c, month);
    return RemoteStore.load(c, month);
  },
  async put(c, o) {
    if (!remoteMode()) return LocalStore.put(c, o);
    try { const saved = (await RemoteStore.put(c, o)) || o; cachePatch(c, saved); return saved; }
    catch (e) {
      if (e.server) throw e;
      await LocalStore.put('queue', { id: uid(), coll: c, obj: o, op: 'put' }); // offline: keep for later
      updateQueueBadge(); const x = { ...o }; delete x._photo; return x;
    }
  },
  async del(c, id) {
    if (!remoteMode()) return LocalStore.del(c, id);
    try { await RemoteStore.del(c, id); cachePatch(c, { id }, true); }
    catch (e) { if (e.server) throw e; await LocalStore.put('queue', { id: uid(), coll: c, objId: id, op: 'del' }); updateQueueBadge(); }
  },
  photoUrl(ref) { return ref?.startsWith('local:') ? LocalStore.photoUrl(ref) : RemoteStore.photoUrl(ref); },
};
let queueCount = 0;
async function updateQueueBadge() { try { queueCount = (await LocalStore.load('queue')).length; } catch { queueCount = 0; } const b = document.getElementById('qbadge'); if (b) b.textContent = queueCount ? `${queueCount} entry sync baaki` : ''; }
async function flushQueue() {
  if (!remoteMode()) return;
  const q = await LocalStore.load('queue');
  for (const item of q) {
    try {
      if (item.op === 'del') await RemoteStore.del(item.coll, item.objId); else await RemoteStore.put(item.coll, item.obj);
      await LocalStore.del('queue', item.id);
    } catch (e) { if (!e.server) break; await LocalStore.del('queue', item.id); }
  }
  updateQueueBadge();
  if (S.offline) { try { await RemoteStore.load('settings'); S.offline = false; const o = document.getElementById('offl'); if (o) o.textContent = ''; } catch { } }
}
setInterval(flushQueue, 30000);
addEventListener('online', flushQueue);

/* ---------- app state ---------- */
const S = { settings: { ...DEFAULTS }, emps: [], ledger: [], months: {}, offline: false };
const activeEmps = () => S.emps.filter(e => e.active !== false).sort((a, b) => a.name.localeCompare(b.name));
const empById = id => S.emps.find(e => e.id === id);

/* offline cache (Google Sheet mode): last loaded data is kept on the device */
async function cacheSet(id, data) { try { await LocalStore.put('meta', { id, data, at: Date.now() }); } catch { } }
// keep the offline copy up to date after every successful save
const BASE_IDX = { settings: 0, employees: 1, ledger: 2 }, MONTH_IDX = { punches: 0, days: 1 };
async function cachePatch(c, o, del) {
  try {
    let key, i;
    if (c in BASE_IDX) { key = 'cache_base'; i = BASE_IDX[c]; }
    else if (c in MONTH_IDX) {
      i = MONTH_IDX[c]; key = o.month ? 'cache_m_' + o.month : null;
      if (del) { for (const m of Object.keys(S.months)) await cachePatch(c, { ...o, month: m }, true); return; }
    } else return;
    if (!key) return;
    const d = await cacheGet(key); if (!d) return;
    const x = { ...o }; delete x._photo;
    d[i] = (d[i] || []).filter(y => y.id !== o.id); if (!del) d[i].push(x);
    await cacheSet(key, d);
  } catch { }
}
async function cacheGet(id) { try { return (await LocalStore.get('meta', id))?.data; } catch { return null; } }
// entries saved offline (still in queue) are shown too
async function withQueue(coll, arr, month) {
  if (!remoteMode()) return arr;
  let q = []; try { q = await LocalStore.load('queue'); } catch { }
  const map = new Map((arr || []).map(x => [x.id, x]));
  for (const it of q) {
    if (it.coll !== coll) continue;
    if (it.op === 'del') map.delete(it.objId);
    else if (!month || it.obj.month === month) { const o = { ...it.obj }; delete o._photo; map.set(o.id, o); }
  }
  return [...map.values()];
}
async function loadCached(key, fn) {
  try { const d = await fn(); if (remoteMode()) { cacheSet(key, d); S.offline = false; } return d; }
  catch (e) {
    if (!remoteMode() || e.server) throw e;
    const c = await cacheGet(key);
    if (!c) throw new Error('Internet nahi hai, aur is device par pehle ka data save nahi hai. Ek baar net ke saath app kholein.');
    S.offline = true; return c;
  }
}
async function loadBase() {
  let [st, em, lg] = await loadCached('cache_base', () => Promise.all([store.load('settings'), store.load('employees'), store.load('ledger')]));
  [st, em, lg] = await Promise.all([withQueue('settings', st), withQueue('employees', em), withQueue('ledger', lg)]);
  const main = (st || []).find(x => x.id === 'main');
  S.settings = { ...DEFAULTS, ...(main || {}) };
  S.emps = em || []; S.ledger = lg || []; S.months = {};
}
async function loadMonth(m, force) {
  if (S.months[m] && !force) return S.months[m];
  let [p, d] = await loadCached('cache_m_' + m, () => Promise.all([store.load('punches', m), store.load('days', m)]));
  [p, d] = await Promise.all([withQueue('punches', p, m), withQueue('days', d, m)]);
  S.months[m] = { punches: p || [], days: d || [] };
  return S.months[m];
}
async function saveSettings(patch) { S.settings = { ...S.settings, ...patch, id: 'main' }; await store.put('settings', S.settings); }

/* ---------- attendance maths ---------- */
// One employee, one date -> status, in/out, worked/late/early/OT minutes
function dayInfo(emp, date, M) {
  const st = S.settings, today = ymd(new Date());
  const dt = new Date(date + 'T00:00:00');
  const isOff = st.weeklyOff.includes(dt.getDay()), isHol = (st.holidays || []).includes(date);
  const base = { date, isOff, isHol, worked: 0, late: 0, early: 0, ot: 0, punches: [] };
  if (emp.joinDate && date < emp.joinDate) return { ...base, code: '', na: true };
  if (emp.leftDate && date > emp.leftDate) return { ...base, code: '', na: true };
  if (date > today) return { ...base, code: '', future: true };
  const ov = M.days.find(x => x.empId === emp.id && x.date === date);
  const ps = M.punches.filter(x => x.empId === emp.id && x.date === date).sort((a, b) => a.time < b.time ? -1 : 1);
  let inT = ov?.in || (ps[0] ? ps[0].time.slice(0, 5) : null);
  let outT = ov?.out || (ps.length > 1 ? ps[ps.length - 1].time.slice(0, 5) : null);
  if (inT && outT && !ov?.out && toMin(outT) - toMin(inT) < 10) outT = null;
  let code;
  if (ov?.status) code = ov.status;
  else if (inT) code = 'P';
  else if (isHol) code = 'H';
  else if (isOff) code = 'WO';
  else code = date === today ? 'NM' : 'A';
  let worked = 0, late = 0, early = 0, ot = 0, missingOut = false;
  const S0 = toMin(st.start), E0 = toMin(st.end);
  if (inT && (code === 'P' || code === 'HD')) {
    const i = toMin(inT);
    const normalDay = !(isOff || isHol);
    if (outT) {
      const o = toMin(outT), span = o - i;
      worked = Math.max(0, span - (span >= 300 ? st.breakMins : 0));
      if (code === 'P' && !ov?.status && worked < st.halfDayHours * 60) code = 'HD';
      if (code === 'P' && normalDay && o < E0 - st.grace) early = E0 - o;
      if (normalDay && o - E0 >= st.otMin) ot = o - E0;
    } else missingOut = date < today;
    if (code === 'P' && normalDay && i > S0 + st.grace) late = i - S0;
  }
  return { ...base, code, inT, outT, worked, late, early, ot, missingOut, punches: ps, ov };
}

function monthEntries(empId, m) { return S.ledger.filter(x => x.empId === empId && x.month === m); }

// Salary for one employee for a month
function monthCalc(emp, m) {
  const M = S.months[m] || { punches: [], days: [] };
  const st = S.settings;
  const [y, mo] = m.split('-').map(Number);
  const dim = new Date(y, mo, 0).getDate();
  const c = { P: 0, A: 0, HD: 0, L: 0, WO: 0, H: 0, NM: 0, offWorked: 0, lateDays: 0, lateMins: 0, earlyMins: 0, otMins: 0, workedMins: 0, payable: 0, days: [] };
  const monthly = emp.salaryType !== 'daily';
  const paidOff = monthly && st.basis !== 'working';
  let offInMonth = 0;
  for (let d = 1; d <= dim; d++) {
    const date = `${m}-${pad(d)}`;
    const di = dayInfo(emp, date, M);
    c.days.push(di);
    if (di.isOff || di.isHol) offInMonth++;
    if (!di.code) continue;
    c[di.code] = (c[di.code] || 0) + 1;
    const offDay = di.isOff || di.isHol;
    let v = 0;
    if (di.code === 'P') v = offDay ? (paidOff ? (st.offWorkExtra ? 2 : 1) : 1) : 1;
    else if (di.code === 'HD') v = offDay ? (paidOff ? 1.5 : 0.5) : 0.5;
    else if (di.code === 'L') v = 1;
    else if (di.code === 'WO' || di.code === 'H') v = paidOff ? 1 : 0;
    if (offDay && (di.code === 'P' || di.code === 'HD')) c.offWorked++;
    c.payable += v;
    c.workedMins += di.worked; c.earlyMins += di.early; c.otMins += di.ot;
    if (di.late) { c.lateDays++; c.lateMins += di.late; }
  }
  const sal = +emp.salary || 0;
  let perDay;
  if (!monthly) perDay = sal;
  else if (st.basis === '30') perDay = sal / 30;
  else if (st.basis === 'working') perDay = sal / Math.max(1, dim - offInMonth);
  else perDay = sal / dim;
  const hourly = perDay / (st.workHours || 8);
  // late: first N late days free
  let lateAmt = 0;
  if (st.lateType !== 'none' && c.lateDays > st.lateFree) {
    const charged = c.days.filter(d => d.late).slice(st.lateFree);
    lateAmt = st.lateType === 'fixed' ? charged.length * st.lateFixed : charged.reduce((s, d) => s + d.late, 0) / 60 * hourly;
  }
  const earlyAmt = st.earlyCut ? c.earlyMins / 60 * hourly : 0;
  const otAmt = emp.otAllowed === false ? 0 : c.otMins / 60 * hourly * (st.otRate || 1);
  const L = monthEntries(emp.id, m);
  const sum = t => L.filter(x => x.type === t).reduce((s, x) => s + (+x.amount || 0), 0);
  const advance = sum('advance'), fine = sum('fine'), bonus = sum('bonus'), paid = sum('payment');
  const earned = perDay * c.payable;
  const net = earned + otAmt + bonus - lateAmt - earlyAmt - fine - advance;
  return { ...c, dim, perDay, hourly, earned, lateAmt, earlyAmt, otAmt, advance, fine, bonus, paid, net, balance: net - paid, entries: L };
}

/* salary of month m is paid on payDay of the next month */
function payDate(m) { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo, Math.min(+S.settings.payDay || 10, 28)); return d; }
function prevMonth(m) { const [y, mo] = m.split('-').map(Number); return ymOf(new Date(y, mo - 2, 1)); }
function fmtDate(ds) { const d = new Date(ds + 'T00:00:00'); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; }
