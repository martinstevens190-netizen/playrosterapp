const STORAGE_KEY = 'earthroster-v186-login-roster-mobile-leftnav';
const HOURLY_RATE = 35;
const app = document.getElementById('app');
const URL_PARAMS = new URLSearchParams(window.location.search);
const PREVIEW_MODE = URL_PARAMS.has('preview');

const STORAGE = (() => {
  try {
    const probe = '__earthroster_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    const memory = {};
    return {
      getItem(key) { return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null; },
      setItem(key, value) { memory[key] = String(value); },
      removeItem(key) { delete memory[key]; },
      clear() { Object.keys(memory).forEach(key => delete memory[key]); }
    };
  }
})();

if (typeof globalThis.structuredClone !== 'function') {
  globalThis.structuredClone = function (value) {
    return JSON.parse(JSON.stringify(value));
  };
}

function melbourneDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Australia/Melbourne',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const get = (type) => parts.find(p => p.type === type)?.value || '';
  return { year: get('year'), month: get('month'), day: get('day') };
}

function todayISO() {
  const { year, month, day } = melbourneDateParts(new Date());
  return `${year}-${month}-${day}`;
}
function parseIsoDate(iso) {
  const [year, month, day] = String(iso || '').split('-').map(Number);
  return {
    year: Number.isFinite(year) ? year : 1970,
    month: Number.isFinite(month) ? month : 1,
    day: Number.isFinite(day) ? day : 1
  };
}
function isoFromUtcDate(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}
function isoToUtcDate(iso, hour = 12) {
  const { year, month, day } = parseIsoDate(iso);
  return new Date(Date.UTC(year, month - 1, day, hour, 0, 0));
}
function addDays(iso, days) {
  const d = isoToUtcDate(iso, 12);
  d.setUTCDate(d.getUTCDate() + days);
  return isoFromUtcDate(d);
}
function isoDayDiff(a, b) {
  const left = isoToUtcDate(a, 12).getTime();
  const right = isoToUtcDate(b, 12).getTime();
  return Math.round((left - right) / 86400000);
}
function startOfWeek(iso = todayISO()) {
  const d = isoToUtcDate(iso, 12);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - day + 1);
  return isoFromUtcDate(d);
}
function endOfWeek(iso = todayISO()) {
  return addDays(startOfWeek(iso), 6);
}
function fmtDate(iso) {
  try { return isoToUtcDate(iso, 12).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Australia/Melbourne' }); }
  catch { return iso; }
}
function fmtFullDate(iso) {
  try { return isoToUtcDate(iso, 12).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'Australia/Melbourne' }); }
  catch { return iso; }
}
function fmtTime(t) {
  if (!t) return '';
  const [h, m] = String(t).split(':').map(Number);
  const date = new Date();
  date.setHours(h || 0, m || 0, 0, 0);
  return date.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
}
function fmtTimeDisplay(t) {
  if (!t) return '--:--';
  const [h, m] = String(t).split(':').map(Number);
  const date = new Date();
  date.setHours(h || 0, m || 0, 0, 0);
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}
function fmtUsDateDisplay(iso) {
  if (!iso) return '';
  const [year, month, day] = String(iso).split('-');
  if (!year || !month || !day) return iso;
  return `${month}/${day}/${year}`;
}
function fmtDateTime(dt) {
  try {
    const d = new Date(dt);
    return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Melbourne' }) + ' ' + d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Melbourne' }).toLowerCase();
  } catch { return dt; }
}

function minsBetween(start, end) {
  const [sh, sm] = String(start).split(':').map(Number);
  const [eh, em] = String(end).split(':').map(Number);
  return Math.max(0, ((eh * 60 + em) - (sh * 60 + sm)) || 0);
}
function fmtDuration(mins) {
  const h = Math.floor((mins || 0) / 60);
  const m = (mins || 0) % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}
function fmtClockFace(mins) {
  const total = Math.max(0, Math.round(mins || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function fmtLiveClockFaceFromIso(iso) {
  if (!iso) return '00:00:00';
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
function fmtLiveDurationFromIso(iso, withSeconds = false) {
  if (!iso) return withSeconds ? '0h 00m 00s' : '0h 00m';
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return withSeconds ? `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s` : `${hours}h ${String(minutes).padStart(2, '0')}m`;
}
function timeSlice(iso) {
  return String(iso || '').slice(11, 16);
}
function money(n) {
  return `$${Number(n || 0).toFixed(2)}`;
}
function uid(prefix='id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}
function esc(v='') {
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
function rangeTimes(step = 15) {
  const out = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += step) {
      out.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  return out;
}
const TIME_OPTIONS = rangeTimes(15);

const ADDRESS_BOOK = [
  '12 River Esplanade, Southbank VIC 3006',
  '25 Harbour Esplanade, Docklands VIC 3008',
  '28 Main Street, Point Cook VIC 3030',
  '9 Watton Street, Werribee VIC 3030',
  '56 High Street, Melton VIC 3337',
  '31 Derrimut Road, Tarneit VIC 3029',
  '20 Caroline Springs Boulevard, Caroline Springs VIC 3023',
  '18 Collins Street, Melbourne VIC 3000',
  '44 Clarendon Street, South Melbourne VIC 3205',
  '77 Acland Street, St Kilda VIC 3182',
  '115 Sydney Road, Brunswick VIC 3056',
  '75 Whitehorse Road, Box Hill VIC 3128'
];

const seedToday = todayISO();
const seedWeek = startOfWeek(seedToday);

const seed = {
  currentUserId: null,
  loginRole: 'admin',
  activeTab: 'home',
  rosterDate: seedToday,
  rosterWeekAnchor: seedToday,
  selectedThreadId: 'team-all',
  mobileThreadOpen: false,
  showMoreMenu: false,
  showChatStarter: false,
  showAttachmentSheet: false,
  composerAttachments: [],
  uiMessage: '',
  modal: null,
  company: { name: 'EarthRoster', business: 'Scheduling Suite' },
  users: [
    { id: 'u1', role: 'admin', status: 'active', name: 'Sophie Westley', title: 'Founder / Admin', email: 'admin@earthroster.app', password: 'admin123', phone: '0423 224 305', address: 'Tarneit VIC', dateOfBirth: '1988-08-18', basicInfo: 'Employer account' },
    { id: 'u2', role: 'employee', status: 'active', name: 'Mary Johnson', title: 'Senior Cleaner', email: 'mary@earthroster.app', password: 'staff123', phone: '0400 111 111', address: 'Southbank VIC', dateOfBirth: '1992-04-21', basicInfo: 'NDIS and residential cleans' },
    { id: 'u3', role: 'employee', status: 'active', name: 'Samuel Brown', title: 'Field Support', email: 'samuel@earthroster.app', password: 'staff123', phone: '0400 222 222', address: 'Docklands VIC', dateOfBirth: '1990-11-03', basicInfo: 'Field support and supplies' },
    { id: 'u4', role: 'employee', status: 'active', name: 'Grace Lee', title: 'Team Lead', email: 'grace@earthroster.app', password: 'staff123', phone: '0400 333 333', address: 'Melbourne VIC', dateOfBirth: '1991-02-09', basicInfo: 'Team lead and quality checks' },
    { id: 'u5', role: 'employee', status: 'active', name: 'Emily Stone', title: 'Cleaner', email: 'emily@earthroster.app', password: 'staff123', phone: '0400 444 555', address: 'Werribee VIC', dateOfBirth: '1994-07-13', basicInfo: 'Residential cleans and support visits' }
  ],
  clients: [
    { id: 'c1', name: 'Nguyen Family', address: ADDRESS_BOOK[0], phone: '0401 121 212', email: 'nguyenfamily@example.com', notes: 'Deep clean + linen change' },
    { id: 'c2', name: 'Harbour Apartments', address: ADDRESS_BOOK[1], phone: '0402 222 333', email: 'ops@harbourapartments.example', notes: 'Support services and tidy-up' },
    { id: 'c3', name: 'Lewis Home', address: ADDRESS_BOOK[2], phone: '0403 333 444', email: 'lewishome@example.com', notes: 'Weekly recurring clean' },
    { id: 'c4', name: 'Hope Community Hub', address: ADDRESS_BOOK[3], phone: '0404 444 555', email: 'admin@hopehub.example', notes: 'Care support visit' },
    { id: 'c5', name: 'Bright Clinic', address: ADDRESS_BOOK[4], phone: '0405 555 666', email: 'bookings@brightclinic.example', notes: 'Morning service window' },
    { id: 'c6', name: 'Rose Family', address: ADDRESS_BOOK[5], phone: '0406 666 777', email: 'rosefamily@example.com', notes: 'Support service + supplies check' },
    { id: 'c7', name: 'Meadow Offices', address: ADDRESS_BOOK[6], phone: '0407 777 888', email: 'hello@meadowoffices.example', notes: 'Office clean' }
  ],
  shifts: [
    { id: 's1', clientId: 'c3', date: addDays(seedWeek, 0), start: '09:00', end: '13:00', theme: 'sand', employeeIds: ['u2', 'u4'], location: ADDRESS_BOOK[2], notes: 'Weekly recurring clean', status: 'Published' },
    { id: 's9', clientId: 'c2', date: addDays(seedWeek, 0), start: '13:30', end: '15:30', theme: 'gumleaf', employeeIds: ['u2'], location: ADDRESS_BOOK[1], notes: 'Afternoon apartment support clean', status: 'Published' },
    { id: 's10', clientId: 'c1', date: addDays(seedWeek, 0), start: '16:00', end: '18:00', theme: 'mauve', employeeIds: ['u2'], location: ADDRESS_BOOK[0], notes: 'Late residential refresh', status: 'Published' },
    { id: 's11', clientId: 'c4', date: addDays(seedWeek, 0), start: '07:00', end: '09:00', theme: 'forest', employeeIds: ['u1'], location: ADDRESS_BOOK[3], notes: 'Admin support check-in', status: 'Published' },
    { id: 's12', clientId: 'c5', date: addDays(seedWeek, 0), start: '09:30', end: '11:00', theme: 'royal', employeeIds: ['u1'], location: ADDRESS_BOOK[4], notes: 'Clinic follow-up and quality review', status: 'Published' },
    { id: 's13', clientId: 'c7', date: addDays(seedWeek, 0), start: '11:30', end: '13:30', theme: 'gumleaf', employeeIds: ['u1'], location: ADDRESS_BOOK[6], notes: 'Office walkthrough and supply drop', status: 'Published' },
    { id: 's14', clientId: 'c6', date: addDays(seedWeek, 0), start: '14:00', end: '16:00', theme: 'dusty', employeeIds: ['u1'], location: ADDRESS_BOOK[5], notes: 'Client support visit', status: 'Published' },
    { id: 's2', clientId: 'c4', date: addDays(seedWeek, 1), start: '11:00', end: '16:00', theme: 'forest', employeeIds: ['u3'], location: ADDRESS_BOOK[3], notes: 'Care support visit', status: 'Published' },
    { id: 's3', clientId: 'c5', date: addDays(seedWeek, 2), start: '07:30', end: '11:30', theme: 'mauve', employeeIds: ['u2'], location: ADDRESS_BOOK[4], notes: 'Morning service window', status: 'Published' },
    { id: 's4', clientId: 'c1', date: addDays(seedWeek, 4), start: '09:00', end: '17:00', theme: 'charcoal', employeeIds: ['u2'], location: ADDRESS_BOOK[0], notes: 'Deep clean + linen change', status: 'Published' },
    { id: 's5', clientId: 'c7', date: addDays(seedWeek, 4), start: '09:30', end: '13:30', theme: 'gumleaf', employeeIds: ['u4'], location: ADDRESS_BOOK[6], notes: 'Office clean', status: 'Published' },
    { id: 's7', clientId: 'c2', date: addDays(seedWeek, 4), start: '11:00', end: '11:30', theme: 'mauve', employeeIds: ['u3'], location: ADDRESS_BOOK[1], notes: 'Clinic touch-up visit', status: 'Published' },
    { id: 's8', clientId: 'c6', date: addDays(seedWeek, 4), start: '13:00', end: '15:00', theme: 'royal', employeeIds: ['u5'], location: ADDRESS_BOOK[5], notes: 'Office reset and bins', status: 'Published' },
    { id: 's6', clientId: 'c4', date: addDays(seedWeek, 0), start: '11:00', end: '16:00', theme: 'forest', employeeIds: ['u5'], location: ADDRESS_BOOK[3], notes: 'Community clean and support visit', status: 'Published' }
  ],
  clockRecords: [
    { id: 'cr1', userId: 'u2', shiftId: 's1', clientId: 'c3', date: addDays(seedWeek, 0), clockIn: `${addDays(seedWeek, 0)}T09:02:00`, clockOut: `${addDays(seedWeek, 0)}T13:03:00`, location: ADDRESS_BOOK[2], source: 'roster' },
    { id: 'cr2', userId: 'u3', shiftId: 's2', clientId: 'c4', date: addDays(seedWeek, 1), clockIn: `${addDays(seedWeek, 1)}T11:01:00`, clockOut: `${addDays(seedWeek, 1)}T16:00:00`, location: ADDRESS_BOOK[3], source: 'roster' },
    { id: 'cr3', userId: 'u2', shiftId: null, clientId: 'c4', date: addDays(seedWeek, 1), clockIn: `${addDays(seedWeek, 1)}T16:30:00`, clockOut: `${addDays(seedWeek, 1)}T18:00:00`, location: ADDRESS_BOOK[3], source: 'manual-approved' }
  ],
  clockApprovals: [
    { id: 'ca1', userId: 'u2', shiftId: 's4', clientId: 'c1', date: addDays(seedWeek, 4), clockIn: `${addDays(seedWeek, 4)}T04:57:00`, clockOut: `${addDays(seedWeek, 4)}T04:57:00`, location: ADDRESS_BOOK[0], status: 'pending', source: 'clock-submitted' }
  ],
  manualRequests: [],
  documents: [
    { id: 'd1', userId: 'u2', type: 'Contract', name: 'Mary Johnson Contract.pdf', uploadedAt: `${seedToday}T10:20:00` }
  ],
  alerts: [
    { id: 'a1', role: 'admin', text: '1 manual clock request waiting for approval.', createdAt: `${seedToday}T09:00:00` },
    { id: 'a2', role: 'employee', text: 'Roster updated for Friday.', createdAt: `${seedToday}T08:15:00` }
  ],
  threads: [
    {
      id: 'team-all', type: 'team', name: 'All staff', memberIds: ['u1','u2','u3','u4'],
      messages: [
        { id: 'm1', authorId: 'u1', text: 'Morning team — please check today’s roster before heading out.', createdAt: `${seedToday}T07:15:00` },
        { id: 'm2', authorId: 'u2', text: 'All set for Southbank.', createdAt: `${seedToday}T07:30:00` }
      ]
    },
    {
      id: 'dm-u1-u2', type: 'dm', name: 'Mary Johnson', memberIds: ['u1','u2'],
      messages: [
        { id: 'm3', authorId: 'u1', text: 'Mary, can you cover Greenline Offices on Monday?', createdAt: `${seedToday}T12:14:00` },
        { id: 'm4', authorId: 'u2', text: 'Yes, I can cover it.', createdAt: `${seedToday}T13:14:00` }
      ]
    }
  ]
};

function buildPreviewState() {
  const preview = (URL_PARAMS.get('preview') || '').toLowerCase();
  if (!preview) return structuredClone(seed);
  const role = URL_PARAMS.get('user') === 'admin' ? 'admin' : 'employee';
  const base = structuredClone(seed);
  const user = base.users.find(u => u.role === role) || base.users[0];
  base.currentUserId = user.id;
  base.loginRole = user.role;
  base.activeTab = URL_PARAMS.get('tab') || (role === 'admin' ? 'roster' : 'clock');
  const previewDate = URL_PARAMS.get('date') || todayISO();
  base.rosterDate = previewDate;
  base.rosterWeekAnchor = previewDate;
  base.previewStaffOpen = false;
  base.previewClientOpen = false;
  base.previewThemeOpen = false;
  base.showMoreMenu = false;
  base.showChatStarter = false;
  base.showAttachmentSheet = false;
  base.mobileThreadOpen = false;
  base.modal = null;
  if (base.activeTab === 'clock' && user.role === 'employee' && URL_PARAMS.get('clock') === 'active') {
    const personalShifts = base.shifts.filter(s => s.employeeIds.includes(user.id));
    const shift = personalShifts.find(s => s.date === base.rosterDate) || personalShifts[0] || null;
    if (shift) {
      base.clockRecords = base.clockRecords.filter(r => !(r.userId === user.id && !r.clockOut));
      const startedAt = new Date(Date.now() - 67 * 60000).toISOString();
      base.clockRecords.unshift({ id: 'preview-clock-live', userId: user.id, shiftId: shift.id, clientId: shift.clientId, date: shift.date, clockIn: startedAt, clockOut: null, location: shift.location, source: 'preview-live' });
    }
  }
  const previewModal = (URL_PARAMS.get('modal') || '').toLowerCase();
  if ((URL_PARAMS.get('theme') || '').toLowerCase() === 'open') base.previewThemeOpen = true;
  if (previewModal) {
    const previewShift = base.shifts.find(s => s.date === base.rosterDate) || base.shifts[0] || null;
    if (previewModal === 'shift-details' && previewShift) base.modal = { type: 'shift-details', data: { shift: previewShift } };
    if (previewModal === 'shift-edit' && previewShift) base.modal = { type: 'shift', data: { shift: previewShift } };
    if (previewModal === 'shift-add') base.modal = { type: 'shift', data: {} };
  }
  return base;
}

function loadState() {
  try {
    const raw = STORAGE.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(seed);
    const loaded = Object.assign(structuredClone(seed), JSON.parse(raw));
    loaded.rosterDate = todayISO();
    loaded.rosterWeekAnchor = todayISO();
    loaded.previewStaffOpen = false;
    loaded.previewClientOpen = false;
    loaded.previewThemeOpen = false;
    return loaded;
  } catch {
    return structuredClone(seed);
  }
}
let state = PREVIEW_MODE ? buildPreviewState() : loadState();

function saveState() { if (PREVIEW_MODE) return; STORAGE.setItem(STORAGE_KEY, JSON.stringify(state)); }
function resetState() { state = structuredClone(seed); saveState(); render(); }
function currentUser() { return state.users.find(u => u.id === state.currentUserId) || null; }
function isDesktopAdminRosterView() { const user = currentUser(); return !!(user && user.role === 'admin' && state.activeTab === 'roster' && !isMobile()); }
function userById(id) { return state.users.find(u => u.id === id); }
function clientById(id) { return state.clients.find(c => c.id === id); }
function shiftById(id) { return state.shifts.find(s => s.id === id); }
function clientNameForShift(shift) { return clientById(shift.clientId)?.name || shift.relatedName || 'Shift'; }
function activeClock(userId) { return state.clockRecords.find(r => r.userId === userId && !r.clockOut) || null; }
function pendingClockApprovalsForUser(userId) { return (state.clockApprovals || []).filter(r => r.userId === userId); }
function pendingClockMinutes(record) { return record.clockIn && record.clockOut ? Math.max(0, Math.round((new Date(record.clockOut) - new Date(record.clockIn)) / 60000)) : 0; }
function shiftsForUser(userId) { return state.shifts.filter(s => s.employeeIds.includes(userId)).sort((a,b)=>`${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`)); }
function shiftsForDate(date) { return state.shifts.filter(s => s.date === date).sort((a,b)=>a.start.localeCompare(b.start)); }
function rosterWeekBase() {
  return state.rosterWeekAnchor || state.rosterDate || todayISO();
}
function weekDates(base = rosterWeekBase()) {
  const start = startOfWeek(base);
  return Array.from({length:7}, (_,i)=>addDays(start,i));
}
function reorderDatesFrom(base, dates) {
  const idx = dates.indexOf(base);
  if (idx === -1) return dates;
  return dates.slice(idx).concat(dates.slice(0, idx));
}
function inCurrentWeek(date) {
  const start = startOfWeek(rosterWeekBase());
  const end = endOfWeek(rosterWeekBase());
  return date >= start && date <= end;
}
function recordMinutes(r) {
  if (!r.clockOut) return 0;
  const start = new Date(r.clockIn), end = new Date(r.clockOut);
  return Math.max(0, Math.round((end - start)/60000));
}
function employeeWeeklySummary(userId) {
  const approved = state.clockRecords.filter(r => r.userId === userId && r.clockOut && inCurrentWeek(r.date));
  const pendingManual = state.manualRequests.filter(r => r.userId === userId && r.status === 'pending' && inCurrentWeek(r.date));
  const pendingClock = pendingClockApprovalsForUser(userId).filter(r => r.status === 'pending' && inCurrentWeek(r.date));
  const declinedClock = pendingClockApprovalsForUser(userId).filter(r => r.status === 'declined' && inCurrentWeek(r.date));
  const approvedMinutes = approved.reduce((s,r)=>s+recordMinutes(r),0);
  const pendingManualMinutes = pendingManual.reduce((s,r)=>s+minsBetween(r.start,r.end),0);
  const pendingClockMinutesTotal = pendingClock.reduce((s,r)=>s+pendingClockMinutes(r),0);
  const pendingMinutes = pendingManualMinutes + pendingClockMinutesTotal;
  return {
    approved,
    pendingManual,
    pendingClock,
    declinedClock,
    approvedMinutes,
    pendingMinutes,
    approvedPay: approvedMinutes / 60 * HOURLY_RATE,
    pendingPay: pendingMinutes / 60 * HOURLY_RATE
  };
}

function adminTimesheetRows() {
  return state.users.filter(u => u.role === 'employee').map(person => {
    const summary = employeeWeeklySummary(person.id);
    return { person, ...summary };
  });
}

function initials(name='') { return name.split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0]).join('').toUpperCase() || 'ER'; }
function setMessage(text='') { state.uiMessage = text; saveState(); render(); if (text) setTimeout(()=>{ if (state.uiMessage===text){ state.uiMessage=''; saveState(); render(); } }, 2400); }
function openModal(type, data={}) { state.modal = { type, data }; saveState(); render(); }
function closeModal() { state.modal = null; saveState(); render(); }
function isMobile() { return window.matchMedia('(max-width: 1023px)').matches; }

const SHIFT_THEME_OPTIONS = [
  { key:'sage', label:'Leaf green', accent:'#6f8947', soft:'#e7efdb' },
  { key:'sand', label:'Olive gold', accent:'#86a91c', soft:'#eff4d7' },
  { key:'forest', label:'Amber gold', accent:'#d79f23', soft:'#fbefcf' },
  { key:'mauve', label:'Rose mauve', accent:'#b23687', soft:'#f6e0f0' },
  { key:'gumleaf', label:'Ocean blue', accent:'#2a84e3', soft:'#e2efff' },
  { key:'charcoal', label:'Deep olive', accent:'#7f944d', soft:'#edf2df' },
  { key:'terracotta', label:'Terracotta', accent:'#ba5c56', soft:'#f3ddda' },
  { key:'brick', label:'Brick red', accent:'#a64a43', soft:'#efd8d3' },
  { key:'copper', label:'Copper', accent:'#b06b50', soft:'#f4dfd5' },
  { key:'peach', label:'Soft peach', accent:'#cf9269', soft:'#f8e7dc' },
  { key:'blush', label:'Blush pink', accent:'#d89a98', soft:'#f7e7e7' },
  { key:'coral', label:'Coral', accent:'#c65a58', soft:'#f5dedd' },
  { key:'apricot', label:'Apricot', accent:'#dfaf63', soft:'#faecd2' },
  { key:'oak', label:'Oak', accent:'#b28e56', soft:'#f2e8d3' },
  { key:'mustard', label:'Mustard', accent:'#c1a04b', soft:'#f7edcf' },
  { key:'sun', label:'Sun gold', accent:'#d4af45', soft:'#faefcc' },
  { key:'citrus', label:'Citrus', accent:'#d5b565', soft:'#fbefd8' },
  { key:'olive', label:'Olive', accent:'#8f8851', soft:'#ece8d7' },
  { key:'moss', label:'Moss', accent:'#98a152', soft:'#edf0da' },
  { key:'fern', label:'Fern', accent:'#8da24b', soft:'#e9efda' },
  { key:'eucalyptus', label:'Eucalyptus', accent:'#9cad71', soft:'#eef2e1' },
  { key:'celery', label:'Celery', accent:'#a8b78d', soft:'#f1f4e8' },
  { key:'pine', label:'Pine', accent:'#4e7558', soft:'#dfe9e0' },
  { key:'spruce', label:'Spruce', accent:'#55745c', soft:'#e1e9e2' },
  { key:'hunter', label:'Hunter', accent:'#4f6f4c', soft:'#dde7dc' },
  { key:'jade', label:'Jade', accent:'#4a8b72', soft:'#dcefe7' },
  { key:'sageblue', label:'Sage blue', accent:'#809a9d', soft:'#e6eeef' },
  { key:'teal', label:'Teal', accent:'#426f7d', soft:'#dbe7ec' },
  { key:'steel', label:'Steel blue', accent:'#4e8097', soft:'#ddebf1' },
  { key:'sky', label:'Sky blue', accent:'#6f9fbe', soft:'#e7f0f7' },
  { key:'royal', label:'Royal blue', accent:'#436cbd', soft:'#dce6f8' },
  { key:'indigo', label:'Indigo', accent:'#335a95', soft:'#d7e1f2' },
  { key:'navy', label:'Navy', accent:'#2f4f7e', soft:'#d5e0ee' },
  { key:'denim', label:'Denim', accent:'#5978a5', soft:'#e1e8f1' },
  { key:'violet', label:'Violet', accent:'#6f5ab5', soft:'#e7e1f7' },
  { key:'lavender', label:'Lavender', accent:'#8f7dc7', soft:'#efeafb' },
  { key:'plum', label:'Plum', accent:'#7a4a7a', soft:'#eaddec' },
  { key:'berry', label:'Berry', accent:'#8c4a66', soft:'#efdee6' },
  { key:'mulberry', label:'Mulberry', accent:'#934d82', soft:'#f0dff0' },
  { key:'wine', label:'Wine', accent:'#7a475e', soft:'#e9dce2' },
  { key:'dusty', label:'Dusty mauve', accent:'#8d657e', soft:'#ede4ea' },
  { key:'graphite', label:'Graphite', accent:'#49515a', soft:'#dde0e4' },
  { key:'slate', label:'Slate', accent:'#596270', soft:'#e3e6eb' },
  { key:'stone', label:'Stone', accent:'#77766d', soft:'#eceae4' },
  { key:'smoke', label:'Smoke', accent:'#6a6f78', soft:'#e6e8ec' }
];
const themes = Object.fromEntries(SHIFT_THEME_OPTIONS.map(option => [option.key, [option.soft, option.accent]]));
function shiftThemeOption(key) { return SHIFT_THEME_OPTIONS.find(option => option.key === key) || SHIFT_THEME_OPTIONS[0]; }
function shiftTheme(shift) { const option = shiftThemeOption(shift.theme); return [option.soft, option.accent]; }
function icon(name) {
  const icons = {
    home: '<svg viewBox="0 0 24 24"><path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    roster: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 3v4M16 3v4M4 10h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 3v4M16 3v4M4 10h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    inbox: '<svg viewBox="0 0 24 24"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m5 8 7 6 7-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v5l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/></svg>',
    clients: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="4" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="14" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="14" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    team: '<svg viewBox="0 0 24 24"><path d="M6 18c0-2 2.2-3.6 5-3.6s5 1.6 5 3.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="9" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    docs: '<svg viewBox="0 0 24 24"><path d="M7 4h7l5 5v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14 4v5h5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    alerts: '<svg viewBox="0 0 24 24"><path d="M12 4a4 4 0 0 1 4 4v2.8c0 1 .4 2 1.1 2.8L18.5 15v1H5.5v-1l1.4-1.4c.7-.8 1.1-1.8 1.1-2.8V8a4 4 0 0 1 4-4z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    account: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 19c0-3 3-5 7-5s7 2 7 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    logout: '<svg viewBox="0 0 24 24"><path d="M10 7V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15 12H4m0 0 3-3m-3 3 3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    directions: '<svg viewBox="0 0 24 24"><path d="M5 19 19 5m0 0-6 1m6-1-1 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  return icons[name] || icons.more;
}

function login(email, password, role) {
  const safeEmail = String(email || '').trim().toLowerCase();
  const safePassword = String(password || '').trim();
  const user = state.users.find(u => u.email.toLowerCase() === safeEmail && u.password === safePassword && (!role || u.role === role || role === 'any'));
  if (!user) return false;
  state.currentUserId = user.id;
  state.loginRole = user.role;
  state.activeTab = 'home';
  state.rosterDate = todayISO();
  state.showMoreMenu = false;
  state.showChatStarter = false;
  state.showAttachmentSheet = false;
  state.composerAttachments = [];
  state.mobileThreadOpen = false;
  state.selectedThreadId = user.role === 'admin' ? 'team-all' : 'dm-u1-u2';
  saveState();
  return true;
}
function logout() { state.currentUserId = null; state.activeTab = 'home'; state.showMoreMenu = false; state.showChatStarter = false; state.showAttachmentSheet = false; state.composerAttachments = []; state.modal = null; saveState(); render(); }

function navForUser(user) {
  return [
    { key: 'home', label: 'Home', icon: 'home', color: 'var(--earth-green)' },
    { key: 'roster', label: 'Roster', icon: 'roster', color: 'var(--earth-sky)' },
    { key: 'inbox', label: 'Chat', icon: 'inbox', color: 'var(--earth-violet)' },
    { key: 'clock', label: 'Clock', icon: 'clock', color: 'var(--earth-amber)' }
  ];
}
function moreItems(user) {
  const adminOnly = [
    { key: 'clients', label: 'Clients', icon: 'clients', color: 'var(--earth-green)' },
    { key: 'team', label: 'Team', icon: 'team', color: 'var(--earth-sky)' }
  ];
  const shared = [
    { key: 'docs', label: 'Documents', icon: 'docs', color: 'var(--earth-brown)' },
    { key: 'alerts', label: 'Alerts', icon: 'alerts', color: 'var(--earth-clay)' },
    { key: 'account', label: 'Account', icon: 'account', color: 'var(--earth-olive)' },
    { key: 'logout', label: 'Log out', icon: 'logout', color: 'var(--earth-clay)' }
  ];
  return user.role === 'admin' ? [...adminOnly, ...shared] : shared;
}
function canAccessTab(user, tab) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return !['clients', 'team'].includes(tab);
}

function renderLogin() {
  const role = state.loginRole || 'admin';
  const isAdmin = role === 'admin';
  return `
    <div class="login-screen v183-login-screen">
      <div class="v183-login-shell">
        <section class="v183-login-hero">
          <div class="v183-login-hero-inner">
            <div class="v183-login-brandline">EARTHROSTER WORKSPACE</div>
            <strong class="v183-login-hubname">Westwondersandco Hub</strong>
            <h1>Welcome to<br>Your Workspace</h1>
            <p>Scheduling, chat, clock-in tools, and cleaner roster access in one polished sign-in experience.</p>
            <div class="v183-login-logo-stage">
              <div class="v183-login-logo-wrap">
                <img src="icon-192.png" alt="EarthRoster" class="login-logo v183-login-logo" />
              </div>
              <span>EARTHROSTER</span>
            </div>
          </div>
        </section>
        <section class="v183-login-panel">
          <div class="v183-login-card">
            <div class="segmented v183-role-toggle" role="tablist" aria-label="Choose sign in role">
              <button type="button" class="${isAdmin ? 'active' : ''}" data-action="set-login-role" data-role="admin">Admin</button>
              <button type="button" class="${!isAdmin ? 'active' : ''}" data-action="set-login-role" data-role="employee">Employee</button>
            </div>
            <form id="login-form" class="stack-form v183-login-form">
              <label>
                <span>Work Email</span>
                <input id="login-email" type="email" value="" placeholder="you@company.com" required autocapitalize="none" spellcheck="false" autocomplete="username">
              </label>
              <label>
                <span>Password</span>
                <input id="login-password" type="password" value="" placeholder="Enter password" required autocomplete="current-password">
              </label>
              <button type="submit" class="btn btn-primary btn-lg v183-submit-btn">Sign In</button>
            </form>
            <div class="v183-login-note">
              <div class="v183-login-note-icon" aria-hidden="true">✓</div>
              <div>
                <strong>${isAdmin ? 'Admin access selected' : 'Employee access selected'}</strong>
                <span>${isAdmin ? 'Manage roster planning, approvals, clients, and team activity.' : 'Open your dashboard, view shifts, message the team, and clock in quickly.'}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;
}

function topShell(user, content) {
  const shellClasses = [
    'app-shell',
    user.role === 'admin' ? 'role-admin' : 'role-employee',
    `tab-${state.activeTab}`,
    state.showMoreMenu ? 'menu-open' : '',
    (state.activeTab === 'inbox' && state.mobileThreadOpen) ? 'thread-open' : '',
    state.modal ? 'modal-open' : '',
    (!isMobile() && user.role === 'admin' && state.activeTab === 'roster') ? 'desktop-roster-focus' : ''
  ].filter(Boolean).join(' ');
  return `
    <div class="${shellClasses}">
      ${renderDesktopSidebar(user)}
      <div class="main-shell">
        ${renderTopbar(user)}
        <main class="main-content">${content}</main>
        ${renderMobileNav(user)}
      </div>
      ${renderMoreMenu(user)}
      ${renderModal(user)}
    </div>
  `;
}

function renderTopbar(user) {
  if (state.activeTab === 'home') return '';
  if (state.activeTab === 'roster' && (isMobile() || (!isMobile() && user.role === 'admin'))) return '';
  return `
    <header class="topbar">
      <div>
        <div class="eyebrow">${user.role === 'admin' ? 'Admin hub' : 'Employee hub'}</div>
        <h2>${tabTitle()}</h2>
      </div>
      <div class="topbar-user">
        <span class="avatar mini">${initials(user.name)}</span>
      </div>
    </header>
  `;
}
function renderDesktopSidebar(user) {
  const base = navForUser(user);
  const desktopItems = [...base, ...moreItems(user).filter(item => item.key !== 'logout'), { key: 'logout', label: 'Log out', icon: 'logout', color: 'var(--earth-clay)' }];
  return `
    <aside class="sidebar-desktop">
      <div class="brand-card">
        <img src="icon-192.png" alt="EarthRoster" />
        <div>
          <strong>EarthRoster</strong>
          <small>${user.role === 'admin' ? 'Admin workspace' : 'Employee workspace'}</small>
        </div>
      </div>
      <div class="side-profile">
        <div class="avatar">${initials(user.name)}</div>
        <div><strong>${esc(user.name)}</strong><small>${esc(user.title)}</small></div>
      </div>
      <nav class="sidebar-nav">
        ${desktopItems.map(item => item.key === 'logout' ? `
          <button class="side-btn logout-btn" data-action="logout"><span class="side-icon" style="color:${item.color}">${icon(item.icon)}</span><span>${item.label}</span></button>` : `
          <button class="side-btn ${state.activeTab === item.key ? 'active' : ''}" data-action="set-tab" data-tab="${item.key}"><span class="side-icon" style="color:${item.color}">${icon(item.icon)}</span><span>${item.label}</span></button>`).join('')}
      </nav>
    </aside>
  `;
}
function renderMobileNav(user) {
  if (isMobile() && (state.showMoreMenu || (state.activeTab === 'inbox' && state.mobileThreadOpen))) return '';
  const items = [...navForUser(user), { key: 'more', label: 'More', icon: 'more', color: 'var(--earth-olive)' }];
  return `
    <nav class="mobile-nav">
      ${items.map(item => `
        <button class="mobile-nav-btn ${item.key !== 'more' && state.activeTab === item.key ? 'active' : ''}" data-action="${item.key === 'more' ? 'open-more' : 'set-tab'}" ${item.key === 'more' ? '' : `data-tab="${item.key}"`}>
          <span class="mobile-nav-icon" style="color:${item.color}"><span class="mobile-nav-glyph">${icon(item.icon)}</span></span>
          <span>${item.label}</span>
        </button>`).join('')}
    </nav>
  `;
}
function renderMoreMenu(user) {
  const items = moreItems(user);
  const mobileClass = items.length > 4 ? 'three-up' : 'two-up';
  return `
    <div class="more-overlay ${state.showMoreMenu ? 'show' : ''}" id="more-overlay" ${state.showMoreMenu ? '' : 'hidden'}>
      <div class="more-sheet compact-more-sheet footer-menu-sheet ${mobileClass}">
        <div class="sheet-handle" aria-hidden="true"></div>
        <div class="more-sheet-topline">
          <div><div class="eyebrow">More</div><h3>Menu</h3></div>
          <button type="button" class="btn btn-secondary more-close" data-action="close-more">Close</button>
        </div>
        <div class="more-grid compact-more-grid ${mobileClass}">
          ${items.map(item => item.key === 'logout' ? `
            <button class="more-card compact-more-card" data-action="logout">
              <span class="more-icon" style="color:${item.color}"><span class="more-glyph">${icon(item.icon)}</span></span>
              <span>${item.label}</span>
            </button>` : `
            <button class="more-card compact-more-card" data-action="set-tab" data-tab="${item.key}">
              <span class="more-icon" style="color:${item.color}"><span class="more-glyph">${icon(item.icon)}</span></span>
              <span>${item.label}</span>
            </button>`).join('')}
        </div>
      </div>
    </div>
  `;
}
function tabTitle() {
  const labels = { home:'Overview', roster:'Roster', inbox:'Chat', clock:'Time clock', clients:'Clients', team:'Team', docs:'Documents', alerts:'Alerts', account:'Account' };
  return labels[state.activeTab] || 'Overview';
}

function homeMetricCard(metric) {
  const dataAttrs = [];
  if (metric.action) dataAttrs.push(`data-action="${metric.action}"`);
  if (metric.tab) dataAttrs.push(`data-tab="${metric.tab}"`);
  if (metric.target) dataAttrs.push(`data-target="${metric.target}"`);
  return `<button class="v195-home-metric" ${dataAttrs.join(' ')}>
    <strong>${esc(String(metric.value))}</strong>
    <span>${esc(metric.label)}</span>
    <small>${esc(metric.hint)}</small>
  </button>`;
}
function homeShiftRow(shift, user) {
  const [soft, accent] = shiftTheme(shift);
  const address = esc((shift.location || '').split(',')[0] || 'Melbourne, Victoria');
  const actionLabel = activeClock(user.id)?.shiftId === shift.id ? 'Open clock' : 'Clock in';
  return `<article class="v195-home-shift-row" style="--soft:${soft};--accent:${accent}">
    <button class="v195-home-shift-main" data-action="open-shift" data-shift-id="${shift.id}">
      <div class="v195-home-shift-time"><strong>${fmtTime(shift.start)}</strong><span>${fmtTime(shift.end)}</span></div>
      <div class="v195-home-shift-copy"><strong>${esc(clientNameForShift(shift))}</strong><span>${address}</span><small>${fmtDuration(minsBetween(shift.start, shift.end))}</small></div>
    </button>
    <button class="btn btn-primary v195-home-shift-cta" data-action="start-shift" data-shift-id="${shift.id}">${actionLabel}</button>
  </article>`;
}
function renderHome(user) {
  const isAdmin = user.role === 'admin';
  const firstName = esc((user.name || '').split(' ')[0] || user.name || 'User');
  const personalAll = shiftsForUser(user.id);
  const personalToday = personalAll.filter(s => s.date === state.rosterDate);
  const employeeSummary = employeeWeeklySummary(user.id);
  const pendingCount = isAdmin
    ? state.manualRequests.filter(r => r.status === 'pending').length + (state.clockApprovals || []).filter(r => r.status === 'pending').length
    : employeeSummary.pendingManual.length + employeeSummary.pendingClock.length;
  const metrics = [
    { value: personalToday.length, label: "Today's shifts", hint: 'Jump to today', action: 'scroll-home-section', target: 'home-today-shifts' },
    { value: personalAll.length, label: 'Your shifts', hint: 'Open roster', action: 'set-tab', tab: 'roster' },
    { value: activeClock(user.id) ? 1 : 0, label: 'Clocked in now', hint: 'Open clock page', action: 'set-tab', tab: 'clock' },
    { value: pendingCount, label: 'Pending approvals', hint: isAdmin ? 'Review pending items' : 'See pending timesheets', action: 'open-pending-approvals' }
  ];
  const visibleShifts = (personalToday.length ? personalToday : personalAll).slice(0, isAdmin ? 4 : 3);
  return `
    <section class="page-stack v195-home-page ${isAdmin ? 'role-admin' : 'role-employee'}">
      <section class="v195-home-hero">
        <div class="v195-home-hero-copy">
          <div class="eyebrow">${isAdmin ? 'ADMIN HUB' : 'EMPLOYEE HUB'}</div>
          <h1>Overview</h1>
        </div>
        <div class="v195-home-avatar">${initials(user.name)}</div>
      </section>

      <section class="panel v195-home-welcome">
        <div class="eyebrow">WELCOME BACK</div>
        <h2>${firstName}.</h2>
        <p>${isAdmin ? 'Your shifts, live clock, and pending approvals in one tighter view.' : 'Your shifts, live clock, and pending timesheets in one tighter view.'}</p>

        <div class="v195-home-metrics">
          ${metrics.map(homeMetricCard).join('')}
        </div>
      </section>

      <section class="panel v195-home-today" id="home-today-shifts">
        <div class="v195-home-section-head">
          <div>
            <h3>Today's shifts</h3>
            <p>${personalToday.length ? `All your shifts for ${fmtFullDate(state.rosterDate)}.` : 'Your next rostered shifts.'}</p>
          </div>
        </div>
        <div class="v195-home-shift-list">
          ${visibleShifts.map(shift => homeShiftRow(shift, user)).join('') || '<div class="empty">No shifts assigned right now.</div>'}
        </div>
      </section>
    </section>
  `;
}
function renderAdminRosterPreview() {
  return '';
}
function renderEmployeeRosterPreview(user) {
  return '';
}
function employeeShiftCard(shift, user, showDate=false) {

  const [soft, accent] = shiftTheme(shift);
  return `
    <article class="employee-shift-card" style="--accent:${accent}; --soft:${soft}">
      <div class="employee-card-main" data-action="open-shift" data-shift-id="${shift.id}">
        <div class="employee-card-top"><strong>${esc(clientNameForShift(shift))}</strong><span>${fmtTime(shift.start)}–${fmtTime(shift.end)}</span></div>
        <div class="employee-card-sub">${showDate ? `${fmtDate(shift.date)} · ` : ''}${shift.location.split(',')[0]}</div>
      </div>
      <div class="employee-card-actions">
        <button class="tiny-btn" data-action="open-shift" data-shift-id="${shift.id}">Details</button>
        <button class="tiny-btn primary" data-action="start-shift" data-shift-id="${shift.id}">${activeClock(user.id)?.shiftId === shift.id ? 'Open clock' : 'Start shift'}</button>
      </div>
    </article>
  `;
}


function renderDesktopRosterQuickRail() {
  const items = [
    { key: 'home', label: 'Home', icon: 'home', color: '#6e8450' },
    { key: 'inbox', label: 'Chat', icon: 'inbox', color: '#8c6d35' },
    { key: 'clock', label: 'Clock', icon: 'clock', color: '#8d6b30' },
    { key: 'more', label: 'More', icon: 'more', color: '#6d7455' }
  ];
  return `
    <aside class="v183-desktop-roster-rail" aria-label="Desktop roster quick menu">
      <div class="v183-desktop-roster-rail-head">MENU</div>
      <div class="v183-desktop-roster-rail-list">
        ${items.map(item => `
          <button class="v183-desktop-roster-rail-btn ${state.activeTab === item.key ? 'active' : ''}" data-action="${item.key === 'more' ? 'open-more' : 'set-tab'}" ${item.key === 'more' ? '' : `data-tab="${item.key}"`}>
            <span class="v183-desktop-roster-rail-icon" style="color:${item.color}">${icon(item.icon)}</span>
            <span>${item.label}</span>
          </button>`).join('')}
      </div>
    </aside>
  `;
}

function renderDesktopAdminRosterTable() {
  const dates = weekDates(rosterWeekBase());
  const staff = state.users.filter(u => u.role === 'employee' && u.status !== 'archived');
  const weekStart = startOfWeek(rosterWeekBase());
  const weekEnd = endOfWeek(rosterWeekBase());
  const formatHeaderDate = (date) => {
    const dayDate = isoToUtcDate(date, 12);
    const weekday = dayDate.toLocaleDateString('en-AU', { weekday: 'short', timeZone: 'Australia/Melbourne' }).replace('.', '');
    const day = dayDate.toLocaleDateString('en-AU', { day: 'numeric', timeZone: 'Australia/Melbourne' });
    const month = dayDate.toLocaleDateString('en-AU', { month: 'short', timeZone: 'Australia/Melbourne' });
    return `${weekday}, ${day} ${month}`;
  };
  const formatWeekRange = (start, end) => {
    const startDate = isoToUtcDate(start, 12);
    const endDate = isoToUtcDate(end, 12);
    const startWeekday = startDate.toLocaleDateString('en-AU', { weekday: 'short', timeZone: 'Australia/Melbourne' }).replace('.', '');
    const endWeekday = endDate.toLocaleDateString('en-AU', { weekday: 'short', timeZone: 'Australia/Melbourne' }).replace('.', '');
    const startDay = startDate.toLocaleDateString('en-AU', { day: 'numeric', timeZone: 'Australia/Melbourne' });
    const endDay = endDate.toLocaleDateString('en-AU', { day: 'numeric', timeZone: 'Australia/Melbourne' });
    const startMonth = startDate.toLocaleDateString('en-AU', { month: 'short', timeZone: 'Australia/Melbourne' });
    const endMonth = endDate.toLocaleDateString('en-AU', { month: 'short', timeZone: 'Australia/Melbourne' });
    return `${startWeekday}, ${startDay} ${startMonth} – ${endWeekday}, ${endDay} ${endMonth}`;
  };
  const shiftCardTheme = (shift) => {
    const map = {
      sand: { bg: 'linear-gradient(180deg,#8dbc28 0%, #5f9918 100%)', edge: '#4a7f12', text: '#ffffff', pill: 'rgba(255,255,255,.18)', sub: 'rgba(255,255,255,.94)' },
      forest: { bg: 'linear-gradient(180deg,#f0c63f 0%, #e8aa21 100%)', edge: '#d5670d', text: '#39280a', pill: 'rgba(255,255,255,.32)', sub: 'rgba(57,40,10,.88)' },
      mauve: { bg: 'linear-gradient(180deg,#da42a8 0%, #ac2a7e 100%)', edge: '#7a1d60', text: '#ffffff', pill: 'rgba(255,255,255,.20)', sub: 'rgba(255,255,255,.94)' },
      gumleaf: { bg: 'linear-gradient(180deg,#1f92f6 0%, #1b76d9 100%)', edge: '#1259a8', text: '#ffffff', pill: 'rgba(255,255,255,.20)', sub: 'rgba(255,255,255,.94)' },
      charcoal: { bg: 'linear-gradient(180deg,#8ca54a 0%, #71853b 100%)', edge: '#5b6c2f', text: '#ffffff', pill: 'rgba(255,255,255,.18)', sub: 'rgba(255,255,255,.92)' },
      sage: { bg: 'linear-gradient(180deg,#7aa756 0%, #5b8940 100%)', edge: '#44692f', text: '#ffffff', pill: 'rgba(255,255,255,.18)', sub: 'rgba(255,255,255,.92)' }
    };
    return map[shift.theme] || map.sage;
  };

  const headCells = dates.map(date => `
    <button class="v182-admin-day-head ${date === state.rosterDate ? 'active' : ''}" data-action="set-roster-date" data-date="${date}">
      <strong>${formatHeaderDate(date)}</strong>
      <small>${dayCountLabel(shiftsForDate(date).length)}</small>
    </button>`).join('');

  const rows = staff.map(person => {
    const cells = dates.map(date => {
      const items = shiftsForUser(person.id).filter(s => s.date === date);
      if (!items.length) return `<div class="v182-admin-cell"><button class="v182-admin-add-slot" data-action="open-add-shift" aria-label="Add shift"><span>+</span></button></div>`;
      return `<div class="v182-admin-cell filled">${items.map(s => {
        const theme = shiftCardTheme(s);
        const durationHours = Math.max(1, Math.round(minsBetween(s.start, s.end) / 60));
        return `<article class="v182-admin-shift-card" style="--shift-bg:${theme.bg}; --shift-edge:${theme.edge}; --shift-text:${theme.text}; --shift-pill:${theme.pill}; --shift-sub:${theme.sub}">
          <button class="v182-admin-shift-main" data-action="open-shift" data-shift-id="${s.id}">
            <div class="v182-admin-shift-top"><strong>${esc(clientNameForShift(s))}</strong><span>${fmtTime(s.start).replace(' ', '')}</span></div>
            <div class="v182-admin-shift-bottom"><small>${fmtTime(s.start)}–${fmtTime(s.end)}</small><em>${durationHours}h</em></div>
          </button>
        </article>`;
      }).join('')}</div>`;
    }).join('');
    return `<div class="v182-admin-grid-row"><div class="v182-admin-person"><strong>${esc(person.name.split(' ')[0])}</strong></div>${cells}</div>`;
  }).join('');

  return `
    <section class="v182-admin-roster-page">
      <header class="v182-admin-roster-hero">
        <div class="v187-roster-hero-left">
          <button class="v187-roster-back" data-action="set-tab" data-tab="home" aria-label="Back to home">←</button>
          <div>
            <div class="eyebrow">EARTH HUB</div>
            <h1>Roster</h1>
          </div>
        </div>
        <div class="v182-admin-hero-dot" aria-hidden="true"></div>
      </header>
      <section class="v182-admin-roster-shell">
        <div class="v182-admin-roster-header">
          <div class="v182-admin-roster-copy">
            <h3>Weekly team roster</h3>
            <div class="v182-admin-rule"></div>
            <div class="eyebrow">ADMIN DESKTOP ROSTER</div>
            <h4>Weekly team roster</h4>
            <p>See the full week roster for employees in one polished desktop view.</p>
          </div>
          <div class="v182-admin-roster-controls">
            <div class="v182-admin-week-range">
              <button class="v182-range-nav" data-action="move-roster" data-offset="-7" aria-label="Previous week">←</button>
              <div class="v182-range-label">${formatWeekRange(weekStart, weekEnd)}</div>
              <button class="v182-range-nav" data-action="move-roster" data-offset="7" aria-label="Next week">→</button>
            </div>
            <button class="v182-add-shift-btn" data-action="open-add-shift">Add shift</button>
          </div>
        </div>
        <div class="v182-admin-grid-wrap">
          <div class="v182-admin-grid-head"><div class="v182-admin-corner">Employees</div>${headCells}</div>
          <div class="v182-admin-grid-body">${rows}</div>
        </div>
      </section>
    </section>
  `;
}

function dayCountLabel(count) {
  return `${count} shift${count === 1 ? '' : 's'}`;
}
function renderDatePill(date, count, compact = false) {
  const dayDate = isoToUtcDate(date, 12);
  const rawDayName = dayDate.toLocaleDateString('en-AU', { weekday: 'short', timeZone: 'Australia/Melbourne' }).replace('.', '');
  const dayName = compact ? rawDayName.slice(0, 3) : rawDayName;
  const dayNumber = dayDate.toLocaleDateString('en-AU', { day: 'numeric', timeZone: 'Australia/Melbourne' });
  const monthNumber = dayDate.toLocaleDateString('en-AU', { month: 'numeric', timeZone: 'Australia/Melbourne' });
  const isActive = state.rosterDate === date;
  const isToday = todayISO() === date;
  return `<button class="date-pill ${compact ? 'compact' : ''} ${isActive ? 'active' : ''} ${isToday ? 'today' : ''}" data-action="set-roster-date" data-date="${date}"><strong>${dayName}</strong><span>${compact ? dayNumber : `${dayNumber}/${monthNumber}`}</span><small>${compact ? count : dayCountLabel(count)}</small>${isToday ? '<em class="today-dot">Today</em>' : ''}</button>`;
}

function renderMobileRosterHeader(user) {
  return `
    <header class="v186-mobile-roster-hero ${user.role === 'admin' ? 'admin' : 'employee'}">
      <div>
        <div class="eyebrow">${user.role === 'admin' ? 'ADMIN HUB' : 'EMPLOYEE HUB'}</div>
        <h1>Roster</h1>
      </div>
      <div class="v186-mobile-roster-avatar">${initials(user.name)}</div>
    </header>
  `;
}

function renderMobileRosterWeekCards(user, dates) {
  const countFor = date => user.role === 'admin' ? shiftsForDate(date).length : shiftsForUser(user.id).filter(s => s.date === date).length;
  return dates.map(date => {
    const d = isoToUtcDate(date, 12);
    const dayName = d.toLocaleDateString('en-AU', { weekday: 'short', timeZone: 'Australia/Melbourne' }).replace('.', '');
    const dayNumber = d.toLocaleDateString('en-AU', { day: 'numeric', timeZone: 'Australia/Melbourne' });
    const count = countFor(date);
    const isActive = state.rosterDate === date;
    const isToday = date === todayISO();
    return `<button class="v186-mobile-day-card ${isActive ? 'active' : ''} ${isToday ? 'today' : ''}" data-action="set-roster-date" data-date="${date}"><strong>${esc(dayName)}</strong><span>${esc(dayNumber)}</span><small>${count}</small><em>${isToday ? 'Today' : `${count} shift${count === 1 ? '' : 's'}`}</em></button>`;
  }).join('');
}

function renderMobileAdminRoster(user) {
  const dates = weekDates(rosterWeekBase());
  const dayShifts = shiftsForDate(state.rosterDate);
  return `
    <section class="v186-mobile-roster-page admin">
      ${renderMobileRosterHeader(user)}
      <section class="v186-mobile-roster-shell">
        <div class="v186-mobile-roster-headline">
          <h3>Shift list</h3>
          <button class="v186-mobile-add-btn" data-action="open-add-shift" aria-label="Add shift">${icon('plus')}</button>
        </div>
        <div class="v186-mobile-week-nav">
          <button class="v186-nav-circle" data-action="move-roster" data-offset="-7" aria-label="Previous week">←</button>
          <div class="v186-week-pill">${fmtDate(startOfWeek(rosterWeekBase()))} – ${fmtDate(endOfWeek(rosterWeekBase()))}</div>
          <button class="v186-nav-circle" data-action="move-roster" data-offset="7" aria-label="Next week">→</button>
        </div>
        <div class="v186-mobile-days">${renderMobileRosterWeekCards(user, dates)}</div>
        <div class="v186-mobile-selected-row"><strong>${fmtFullDate(state.rosterDate)}</strong><span>${dayShifts.length} shift${dayShifts.length === 1 ? '' : 's'}</span></div>
        ${dayShifts.length ? `<div class="v186-mobile-day-block">${dayShifts.map(s => { const theme = shiftTheme(s); return `<article class="v186-mobile-admin-shift" style="--accent:${theme[1]};--soft:${theme[0]}"><button class="v186-mobile-admin-main" data-action="open-shift" data-shift-id="${s.id}"><div><strong>${esc(clientNameForShift(s))}</strong><small>${esc(s.location.split(',')[0])}</small></div><span>${fmtTime(s.start)}–${fmtTime(s.end)}</span></button><div class="v186-mobile-admin-foot"><em>${s.employeeIds.map(id => esc((userById(id)?.name || '').split(' ')[0])).join(', ')}</em><button class="tiny-btn" data-action="edit-shift" data-shift-id="${s.id}">Edit</button></div></article>`; }).join('')}</div>` : `<div class="v186-mobile-empty"><span>🌿</span><p>No shifts scheduled for this day.</p><span>🌿</span></div>`}
      </section>
    </section>
  `;
}

function renderMobileEmployeeRoster(user) {
  const dates = weekDates(rosterWeekBase());
  const dayShifts = shiftsForUser(user.id).filter(s => s.date === state.rosterDate);
  return `
    <section class="v186-mobile-roster-page employee">
      ${renderMobileRosterHeader(user)}
      <section class="v186-mobile-roster-shell employee">
        <div class="v186-mobile-roster-headline no-action"><h3>My roster calendar</h3></div>
        <div class="v186-mobile-week-nav">
          <button class="v186-nav-circle" data-action="move-roster" data-offset="-7" aria-label="Previous week">←</button>
          <div class="v186-week-pill">${fmtDate(startOfWeek(rosterWeekBase()))} – ${fmtDate(endOfWeek(rosterWeekBase()))}</div>
          <button class="v186-nav-circle" data-action="move-roster" data-offset="7" aria-label="Next week">→</button>
        </div>
        <div class="v186-mobile-days employee">${renderMobileRosterWeekCards(user, dates)}</div>
        <div class="v186-mobile-selected-row"><strong>${fmtFullDate(state.rosterDate)}</strong><span>${dayShifts.length} shift${dayShifts.length === 1 ? '' : 's'}</span></div>
        ${dayShifts.length ? `<div class="v186-mobile-day-block">${dayShifts.map(s => { const theme = shiftTheme(s); return `<article class="v186-mobile-employee-card" style="--accent:${theme[1]};--soft:${theme[0]}"><div class="v186-mobile-employee-top"><div><strong>${esc(clientNameForShift(s))}</strong><small>${esc(s.location.split(',')[0])}</small></div><span>${fmtTime(s.start)}–${fmtTime(s.end)}</span></div><div class="v186-mobile-employee-actions"><button class="v186-btn secondary" data-action="open-shift" data-shift-id="${s.id}">Details</button><button class="v186-btn primary" data-action="start-shift" data-shift-id="${s.id}">${activeClock(user.id)?.shiftId === s.id ? 'Open clock' : 'Start shift'}</button></div></article>`; }).join('')}</div>` : `<div class="v186-mobile-empty"><span>🌿</span><p>No shifts for this day.</p><span>🌿</span></div>`}
      </section>
    </section>
  `;
}

function renderRoster(user) {
  const dates = weekDates(state.rosterDate);
  if (user.role === 'admin') {
    if (!isMobile()) {
      return renderDesktopAdminRosterTable();
    }
    return renderMobileAdminRoster(user);
  }
  const dayShifts = shiftsForUser(user.id).filter(s=>s.date===state.rosterDate);
  if (isMobile()) {
    return renderMobileEmployeeRoster(user);
  }
  return `
    <section class="page-stack">
      <div class="panel colorful-roster-panel calendar-panel calendar-panel-refined">
        <div class="panel-head roster-panel-head-refined"><div><div class="eyebrow">EMPLOYEE HUB</div><h3>Roster</h3></div></div>
        <div class="mobile-week-nav desktop-week-nav">
          <button class="circle-btn week-nav-btn" data-action="move-roster" data-offset="-7" aria-label="Previous week">←</button>
          <div class="week-pill mobile-week-pill">${fmtDate(startOfWeek(rosterWeekBase()))} – ${fmtDate(endOfWeek(rosterWeekBase()))}</div>
          <button class="circle-btn week-nav-btn" data-action="move-roster" data-offset="7" aria-label="Next week">→</button>
        </div>
        <div class="week-strip employee-week-strip colorful-week-strip roster-date-strip desktop-date-strip-wide">
          ${dates.map(d => renderDatePill(d, shiftsForUser(user.id).filter(s=>s.date===d).length)).join('')}
        </div>
        <div class="selected-date-heading selected-date-heading-refined"><strong>${fmtFullDate(state.rosterDate)}</strong><span>${dayShifts.length} shift${dayShifts.length===1?'':'s'}</span></div>
        <div class="employee-shift-grid colorful-employee-grid">
          ${dayShifts.map(s => employeeShiftCard(s, user, false)).join('') || '<div class="empty calendar-empty-state">No shifts for this date.</div>'}
        </div>
      </div>
    </section>
  `;
}

function renderClock(user) {
  if (user.role === 'admin') {
    const rows = adminTimesheetRows();
    const pendingClock = (state.clockApprovals || []).filter(r => r.status === 'pending');
    const pendingManual = state.manualRequests.filter(r=>r.status==='pending');
    return `
      <section class="page-stack">
        <div class="metric-grid compact-metrics">
          <div class="metric-card"><strong>${state.clockRecords.filter(r=>!r.clockOut).length}</strong><span>Clocked in now</span></div>
          <div class="metric-card"><strong>${pendingClock.length}</strong><span>Clock-out approvals</span></div>
          <div class="metric-card"><strong>${pendingManual.length}</strong><span>Pending manual</span></div>
          <div class="metric-card"><strong>${rows.reduce((sum, row) => sum + row.pendingMinutes, 0) ? fmtDuration(rows.reduce((sum, row) => sum + row.pendingMinutes, 0)) : '0h 00m'}</strong><span>Total pending hours</span></div>
        </div>
        <section class="panel" id="admin-pending-approvals">
          <div class="panel-head"><div><h3>Submitted clock records</h3><p>Review clock-out submissions before they move into approved timesheets.</p></div></div>
          <div class="request-list">
            ${pendingClock.map(r => {
              const person = userById(r.userId);
              const shift = r.shiftId ? shiftById(r.shiftId) : null;
              return `
              <article class="request-card approval-card">
                <div>
                  <strong>${esc(person?.name || '')}</strong>
                  <span>${esc(r.clientName || clientNameForShift(shift || { clientId: r.clientId }))}</span>
                  <small>${fmtDate(r.date)} · ${fmtTime(timeSlice(r.clockIn))} – ${fmtTime(timeSlice(r.clockOut))} · ${fmtDuration(pendingClockMinutes(r))}</small>
                  <small>${esc(r.location || '')}</small>
                </div>
                <div class="row-actions">
                  <button class="tiny-btn primary" data-action="approve-clock-approval" data-approval-id="${r.id}">Approve</button>
                  <button class="tiny-btn" data-action="decline-clock-approval" data-approval-id="${r.id}">Decline</button>
                </div>
              </article>`;
            }).join('') || '<div class="empty">No clock submissions waiting for approval.</div>'}
          </div>
        </section>
        <section class="panel">
          <div class="panel-head"><div><h3>Pending manual timesheets</h3><p>Approve or decline requests.</p></div></div>
          <div class="request-list">
            ${pendingManual.map(r => `
              <article class="request-card">
                <div><strong>${esc(userById(r.userId)?.name || '')}</strong><span>${fmtDate(r.date)} · ${fmtTime(r.start)}–${fmtTime(r.end)}</span><small>${esc(r.relatedName || '')}</small></div>
                <div class="row-actions"><button class="tiny-btn primary" data-action="approve-request" data-request-id="${r.id}">Approve</button><button class="tiny-btn" data-action="decline-request" data-request-id="${r.id}">Decline</button></div>
              </article>`).join('') || '<div class="empty">No pending manual requests.</div>'}
          </div>
        </section>
        <section class="panel">
          <div class="panel-head"><div><h3>Employee timesheets</h3><p>Approved hours, pending clock approvals, and pay.</p></div></div>
          <div class="timesheet-grid">
            ${rows.map(row => `
              <article class="timesheet-summary-card">
                <div class="timesheet-summary-head"><strong>${esc(row.person.name)}</strong><span>${fmtDuration(row.approvedMinutes)}</span></div>
                <div class="timesheet-stats"><div><small>Approved pay</small><strong>${money(row.approvedPay)}</strong></div><div><small>Pending hours</small><strong>${fmtDuration(row.pendingMinutes)}</strong></div><div><small>Pending est.</small><strong>${money(row.pendingPay)}</strong></div></div>
              </article>`).join('')}
          </div>
        </section>
      </section>
    `;
  }
  const summary = employeeWeeklySummary(user.id);
  const active = activeClock(user.id);
  const todaysShift = shiftsForUser(user.id).find(s => s.date === state.rosterDate) || shiftsForUser(user.id)[0];
  const activeShift = active?.shiftId ? shiftById(active.shiftId) : todaysShift;
  const primaryClient = activeShift ? clientNameForShift(activeShift) : 'Manual time entry';
  const shiftDuration = activeShift ? minsBetween(activeShift.start, activeShift.end) : 0;
  const clockFace = active ? fmtLiveClockFaceFromIso(active.clockIn) : `${fmtClockFace(shiftDuration)}:00`;
  const clockLabel = active ? 'HRS · MINS · SECS' : 'HRS · MINS';
  const clockWindow = activeShift ? `${fmtTime(activeShift.start)} – ${fmtTime(activeShift.end)}` : 'Open correction form';
  const shiftDateLabel = activeShift ? fmtDate(activeShift.date).replace(',', '') : 'No shift selected';
  const clockAction = active ? 'clock-out' : (todaysShift ? 'start-shift' : 'open-manual-request');
  const clockActionLabel = active ? 'CLOCK OUT NOW' : (todaysShift ? 'CLOCK IN NOW' : 'OPEN FORM');
  const clockActionHint = active ? 'Tap to clock out and send for approval' : (todaysShift ? 'Tap to clock in and start your day' : 'Open a corrected time entry');
  const summaryApprovedLabel = summary.approved.length ? `${summary.approved.length} approved record${summary.approved.length === 1 ? '' : 's'}` : '';
  return `
    <section class="page-stack employee-clock-page employee-clock-v169 refined-employee-clock-page">
      <section class="clock-hero-shell-v169">
        <article class="clock-hero-card-v169">
          <div class="clock-hero-copy-v169">
            <div class="eyebrow">Employee clock</div>
            <h3>${active ? 'Shift in progress' : 'Ready to clock in'}</h3>
            <p>${active ? 'Your live timer is running. Finish when your shift is complete and it will move to admin approval.' : 'Quick and easy clock screen for mobile and desktop.'}</p>
          </div>

          <button class="clock-stage-panel-v169 ${active ? 'active' : ''}" data-action="${clockAction}" ${todaysShift && !active ? `data-shift-id="${todaysShift.id}"` : ''}>
            <div class="clock-stage-top-v169">
              <div class="clock-stage-title-v169">
                <span></span>
                <strong>${active ? 'SHIFT IN PROGRESS' : 'START SHIFT'}</strong>
                <span></span>
              </div>
              <p>${clockActionHint}</p>
              <div class="clock-stage-meta-v174">
                <strong>${esc(primaryClient)}</strong>
                <span>${shiftDateLabel} · ${clockWindow}</span>
                <small>${esc(active?.location || activeShift?.location || 'Melbourne, Victoria')}</small>
              </div>
            </div>

            <div class="clock-stage-body-v169">
              <div class="clock-stage-waves-v169" aria-hidden="true"></div>
              <div class="clock-stage-leaves-v169 left" aria-hidden="true"></div>
              <div class="clock-stage-leaves-v169 right" aria-hidden="true"></div>

              <div class="clock-orb-v169 ${active ? 'active' : ''}">
                <div class="clock-orb-inner-v169">
                  <span class="clock-orb-badge-v169" aria-hidden="true">${icon('clock')}</span>
                  <strong class="live-clock-output" ${active ? `data-clock-in="${active.clockIn}" data-format="clock-face"` : ''}>${clockFace}</strong>
                  <span class="clock-orb-sub-v169">${clockLabel}</span>
                  <em>${clockWindow}</em>
                </div>
                <span class="clock-orb-arc-v169" aria-hidden="true"></span>
                <span class="clock-orb-knob-v169" aria-hidden="true"></span>
              </div>
            </div>

            <div class="clock-stage-cta-v169">
              <span class="clock-stage-cta-copy-v169">${clockActionLabel}</span>
              <span class="clock-stage-cta-icon-v169" aria-hidden="true">${icon('directions')}</span>
            </div>

            <div class="clock-stage-security-v169">
              <span class="clock-stage-security-dot-v169" aria-hidden="true"></span>
              <span>${active ? 'Live timer running' : 'Your clock in is secure'}</span>
            </div>
          </button>
        </article>

        <section class="clock-metrics-grid-v169">
          <div class="metric-card clock-metric-card-v169"><strong>${fmtDuration(summary.approvedMinutes)}</strong><span>Approved hours</span></div>
          <div class="metric-card clock-metric-card-v169"><strong>${money(summary.approvedPay)}</strong><span>Approved pay</span></div>
          <div class="metric-card clock-metric-card-v169"><strong>${fmtDuration(summary.pendingMinutes)}</strong><span>Pending approval</span></div>
          <div class="metric-card clock-metric-card-v169"><strong>${money(summary.pendingPay)}</strong><span>Pending est.</span></div>
        </section>
      </section>

      <section class="panel clean-timesheet-panel weekly-timesheet-spotlight">
        <div class="timesheet-hero-bar timesheet-spotlight-head">
          <div class="timesheet-heading-copy">
            <div class="eyebrow">Weekly summary</div>
            <h3>This week timesheet</h3>
            ${summaryApprovedLabel ? `<p>${summaryApprovedLabel}</p>` : ''}
          </div>
          <button class="btn btn-secondary entry-request-btn" data-action="open-manual-request"><span class="entry-request-icon" aria-hidden="true">${icon('clock')}</span><span>Missed or corrected time entry</span></button>
        </div>
        <div class="timesheet-summary-banner">
          <div class="timesheet-summary-chip">Approved this week</div>
          <strong>${fmtDuration(summary.approvedMinutes)}</strong>
          <small>${money(summary.approvedPay)} approved pay</small>
        </div>
        <div class="timesheet-list polished-timesheet-list">
          ${summary.approved.map(r => `
            <article class="timesheet-entry polished-timesheet-entry">
              <div><strong>${fmtDate(r.date)}</strong><span>${fmtTime(timeSlice(r.clockIn))} – ${fmtTime(timeSlice(r.clockOut))}</span></div>
              <div><strong>${fmtDuration(recordMinutes(r))}</strong><small>${money(recordMinutes(r)/60*HOURLY_RATE)}</small></div>
            </article>`).join('') || '<div class="empty">No approved entries in this week yet.</div>'}
        </div>
      </section>

      <section class="panel clean-timesheet-panel approval-timesheet-spotlight" id="employee-pending-approvals">
        <div class="panel-head compact-panel-head timesheet-spotlight-head"><div><h3>Submitted for approval</h3></div></div>
        <div class="request-list polished-request-list">
          ${summary.pendingClock.map(r => `
            <article class="request-card approval-card employee-pending-card polished-request-card">
              <div><strong>${esc(r.clientName || clientById(r.clientId)?.name || 'Shift')}</strong><span>${fmtDate(r.date)} · ${fmtTime(timeSlice(r.clockIn))} – ${fmtTime(timeSlice(r.clockOut))}</span><small>${fmtDuration(pendingClockMinutes(r))} · Clock submission pending approval</small></div>
              <div><strong>Pending</strong><small>${money(pendingClockMinutes(r)/60*HOURLY_RATE)} est.</small></div>
            </article>`).join('')}
          ${summary.pendingManual.map(r => `
            <article class="request-card polished-request-card">
              <div><strong>${fmtDate(r.date)}</strong><span>${fmtTime(r.start)} – ${fmtTime(r.end)}</span><small>${esc(r.relatedName || '')}</small></div>
              <div><strong>Pending</strong><small>${money(minsBetween(r.start,r.end)/60*HOURLY_RATE)} est.</small></div>
            </article>`).join('')}
          ${!summary.pendingClock.length && !summary.pendingManual.length ? '<div class="empty">No items waiting for approval.</div>' : ''}
        </div>
      </section>
    </section>
  `;
}

function visibleThreads(user) {
  return state.threads.filter(t => t.memberIds.includes(user.id));
}
function currentThread(user) {
  return visibleThreads(user).find(t=>t.id===state.selectedThreadId) || visibleThreads(user)[0] || null;
}
function threadTitle(thread, user) {
  if (!thread) return '';
  if (thread.type === 'team') return thread.name;
  const other = thread.memberIds.find(id=>id!==user.id);
  return userById(other)?.name || thread.name;
}

function ensureDirectThread(a, b) {
  const ids = [a, b].sort();
  let thread = state.threads.find(t => t.type === 'dm' && [...t.memberIds].sort().join('|') === ids.join('|'));
  if (!thread) {
    const other = userById(b);
    thread = {
      id: uid('dm'),
      type: 'dm',
      name: other?.name || 'Direct message',
      memberIds: ids,
      messages: []
    };
    state.threads.unshift(thread);
  }
  return thread;
}

function openDirectMessage(otherUserId) {
  const user = currentUser();
  if (!user || !otherUserId || otherUserId === user.id) return;
  const thread = ensureDirectThread(user.id, otherUserId);
  state.selectedThreadId = thread.id;
  state.activeTab = 'inbox';
  state.mobileThreadOpen = true;
  state.showChatStarter = false;
  saveState();
  render();
}

function renderAttachmentPills(attachments = []) {
  if (!attachments.length) return '';
  return `<div class="message-attachments">${attachments.map(file => `<span class="attachment-pill">${esc(file.name || 'Attachment')}</span>`).join('')}</div>`;
}
function renderInbox(user) {
  const threads = visibleThreads(user);
  const thread = currentThread(user);
  const mobileOpen = state.mobileThreadOpen && isMobile();
  const otherEmployees = state.users.filter(u => u.role === 'employee' && u.status === 'active' && u.id !== user.id);
  const starterHtml = state.showChatStarter ? `
      <div class="chat-starter-sheet">
        ${user.role === 'employee' ? `<button class="starter-row" data-action="message-admin"><span class="starter-icon">${icon('account')}</span><span><strong>Message admin</strong><small>Open a direct chat with Sophie</small></span></button>` : ''}
        <button class="starter-row" data-action="open-team-chat"><span class="starter-icon">${icon('team')}</span><span><strong>All staff group chat</strong><small>Open the shared team conversation</small></span></button>
        ${user.role === 'admin' ? otherEmployees.map(person => `<button class="starter-row" data-action="open-chat-user" data-user-id="${person.id}"><span class="starter-icon">${icon('inbox')}</span><span><strong>${esc(person.name)}</strong><small>${esc(person.title || 'Employee')}</small></span></button>`).join('') : ''}
      </div>` : '';
  const listHtml = `
    <div class="inbox-list-panel ${mobileOpen ? 'hide-mobile' : ''}">
      <div class="chat-toolbar">
        <div class="chat-title-wrap"><h3>Conversations</h3></div>
        <div class="chat-toolbar-actions"><button class="chat-toolbar-btn" type="button" aria-label="New chat" data-action="toggle-chat-starter">${icon('plus')}</button></div>
      </div>
      ${starterHtml}
      <div class="chat-search-row compact-chat-search-row">
        <input class="search-input compact-chat-search" id="thread-search" placeholder="Search conversations" />
      </div>
      <div class="chat-filter-row"><span class="filter-chip active">All</span><span class="filter-chip">Unread</span><span class="filter-chip">Teams</span></div>
      <div class="thread-list colorful-threads modern-thread-list">
        ${threads.map((t, index) => {
          const last = t.messages[t.messages.length-1];
          const isTeam = t.type === 'team';
          const colors = ['#7b96a4','#f28c61','#4ca0e8','#a00cff','#b8166a','#f0be2d','#6eb08b'];
          const color = colors[index % colors.length];
          return `
            <button class="thread-row modern-thread ${thread?.id===t.id?'active':''} ${isTeam ? 'team' : 'person'}" data-action="open-thread" data-thread-id="${t.id}">
              <span class="thread-avatar modern-avatar" style="--thread-color:${color}">${isTeam ? icon('team') : initials(threadTitle(t, user))}</span>
              <span class="thread-copy modern-thread-copy"><strong>${esc(threadTitle(t,user))}</strong><small>${esc(last?.text || '')}</small></span>
              <span class="thread-meta"><em>${last ? new Date(last.createdAt).toLocaleDateString('en-AU',{weekday:'short'}) : ''}</em></span>
            </button>`;
        }).join('')}
      </div>
    </div>`;
  const attachmentMenu = state.showAttachmentSheet ? `
      <div class="attachment-sheet">
        <button class="attachment-option" type="button" data-action="pick-attachment" data-kind="image">Photo</button>
        <button class="attachment-option" type="button" data-action="pick-attachment" data-kind="video">Video</button>
        <button class="attachment-option" type="button" data-action="pick-attachment" data-kind="file">File</button>
      </div>` : '';
  const pendingAttachments = state.composerAttachments?.length ? `<div class="composer-attachments">${state.composerAttachments.map((file, i) => `<span class="attachment-pill">${esc(file.name)} <button type="button" class="attachment-remove" data-action="remove-attachment" data-index="${i}">×</button></span>`).join('')}</div>` : '';
  const threadHtml = thread ? `
    <div class="inbox-thread-panel ${mobileOpen ? 'show-mobile' : ''}">
      <div class="thread-head colorful-thread-head app-chat-head">
        ${isMobile() ? '<button class="btn btn-secondary btn-icon-only" data-action="back-inbox">←</button>' : ''}
        <div class="avatar mini modern-chat-avatar">${thread.type==='team' ? icon('team') : initials(threadTitle(thread,user))}</div>
        <div class="thread-head-copy"><strong>${esc(threadTitle(thread,user))}</strong><p>${thread.type==='team' ? 'Team chat' : 'Direct message'}</p></div>
      </div>
      <div class="message-stack colorful-messages pinned-chat-stack">
        ${thread.messages.map(msg => {
          const mine = msg.authorId === user.id;
          const author = esc(userById(msg.authorId)?.name || '');
          return `<article class="message-bubble modern-bubble ${mine?'mine':'theirs'}">${!mine ? `<strong class="bubble-author">${author}</strong>` : ''}${msg.text ? `<p>${esc(msg.text)}</p>` : ''}${renderAttachmentPills(msg.attachments || [])}<div class="bubble-time-row"><small>${fmtDateTime(msg.createdAt)}</small></div></article>`;
        }).join('')}
      </div>
      ${pendingAttachments}
      ${attachmentMenu}
      <form class="composer colorful-composer sticky-composer clean-composer" id="message-form">
        <button class="composer-icon" type="button" aria-label="Attachments" data-action="toggle-attachment-sheet">${icon('plus')}</button>
        <input id="message-input" placeholder="Type a message" />
        <button class="composer-send" type="submit">Send</button>
      </form>
    </div>` : `<div class="panel empty">No conversation selected.</div>`;
  return `<section class="inbox-layout modern-inbox-layout ${mobileOpen ? 'thread-full-open' : ''}">${listHtml}${threadHtml}</section>`;
}

function renderClients() {
  return `
    <section class="page-stack">
      <section class="panel clients-page-panel">
        <div class="panel-head"><div><h3>Clients</h3><p>Import or manage them individually.</p></div><div class="row-actions clients-actions"><button class="btn btn-secondary import-clients-btn" data-action="import-clients">Import</button><button class="btn btn-primary add-client-btn" data-action="open-client-modal">Add</button></div></div>
        <input id="client-search" class="search-input" placeholder="Search clients" />
        <div class="client-grid modern-client-grid">
          ${state.clients.map(c => `
            <article class="client-card modern-client-card">
              <div><strong>${esc(c.name)}</strong><p>${esc(c.address)}</p><small>${esc(c.phone || '')}${c.email ? ` · ${esc(c.email)}` : ''}</small></div>
              <button class="tiny-btn" data-action="edit-client" data-client-id="${c.id}">Edit</button>
            </article>`).join('')}
        </div>
      </section>
    </section>
  `;
}

function renderTeam() {
  const active = state.users.filter(u=>u.status==='active'&&u.role==='employee');
  const admins = state.users.filter(u=>u.status==='active'&&u.role==='admin');
  const archived = state.users.filter(u=>u.status==='archived');
  const block = (title, list, extra='') => `
    <section class="panel"><div class="panel-head"><div><h3>${title}</h3><p>${list.length} people</p></div>${extra}</div><div class="team-list">${list.map(u => `
      <article class="person-row"><span class="avatar mini">${initials(u.name)}</span><div><strong>${esc(u.name)}</strong><p>${esc(u.title)} · ${esc(u.email)}</p></div><div class="row-actions">${u.status==='active' ? `<button class="tiny-btn" data-action="edit-user" data-user-id="${u.id}">Edit</button>${u.role==='employee'?`<button class="tiny-btn" data-action="archive-user" data-user-id="${u.id}">Archive</button>`:''}` : `<button class="tiny-btn" data-action="restore-user" data-user-id="${u.id}">Restore</button>`}</div></article>`).join('') || '<div class="empty">Nothing here.</div>'}</div></section>`;
  return `<section class="page-stack">${block('Active users', active, '<button class="btn btn-primary" data-action="open-user-modal">Add user</button>')}${block('Admin users', admins)}${block('Archived users', archived)}</section>`;
}

function renderDocs() {
  const user = currentUser();
  const docUsers = user.role === 'admin' ? state.users.filter(u=>u.status==='active') : [user];
  const visibleDocs = user.role === 'admin' ? state.documents : state.documents.filter(d=>d.userId===user.id);
  const grouped = docUsers.map(person => ({ person, docs: visibleDocs.filter(d => d.userId === person.id) })).filter(group => user.role === 'admin' || group.docs.length || group.person.id === user.id);
  return `
    <section class="page-stack docs-page-stack">
      <section class="panel docs-upload-panel">
        <div class="panel-head"><div><h3>${user.role === 'admin' ? 'Add employee document' : 'Upload my document'}</h3><p>${user.role === 'admin' ? 'Store licences, inductions and compliance records.' : 'Upload and manage your own records.'}</p></div></div>
        <form id="doc-form" class="stack-form docs-form">
          ${user.role === 'admin' ? `<label>Employee<select name="userId">${docUsers.map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('')}</select></label>` : `<input type="hidden" name="userId" value="${user.id}">`}
          <div class="form-grid two">
            <label>Title<input name="title" placeholder="Document title"></label>
            <label>Category<input name="type" placeholder="Contract, licence, police check"></label>
          </div>
          <label>Note<textarea name="note" placeholder="Optional note"></textarea></label>
          <label class="file-upload-field">File<input name="file" id="doc-file-input" type="file" required></label>
          <div class="form-actions end"><button class="btn btn-primary" type="submit">Save document</button></div>
        </form>
      </section>
      ${grouped.map(group => `
        <section class="panel docs-folder-panel">
          <div class="panel-head"><div><div class="eyebrow">Folder</div><h3>${esc(group.person.name)}</h3><p>${group.docs.length} document${group.docs.length===1?'':'s'}</p></div></div>
          <div class="list-simple docs-list-grid">
            ${group.docs.map(d=>`<article class="simple-row doc-card"><div><strong>${esc(d.title || d.name)}</strong><span>${esc(d.type)}${d.note ? ` · ${esc(d.note)}` : ''}</span><small>${fmtDateTime(d.uploadedAt)}</small></div><button class="tiny-btn" data-action="delete-doc" data-doc-id="${d.id}">Delete</button></article>`).join('') || '<div class="empty">No documents in this folder yet.</div>'}
          </div>
        </section>`).join('')}
    </section>`;
}
function renderAlerts(user) {
  const alerts = state.alerts.filter(a => a.role === user.role || a.role === 'all');
  return `<section class="page-stack"><section class="panel"><div class="panel-head"><div><h3>Alerts</h3><p>Updates, approvals, and reminders.</p></div></div><div class="list-simple">${alerts.map(a=>`<div class="simple-row"><strong>${esc(a.text)}</strong><span>${fmtDateTime(a.createdAt)}</span></div>`).join('') || '<div class="empty">No alerts right now.</div>'}</div></section></section>`;
}
function renderAccount(user) {
  return `
    <section class="page-stack">
      <section class="panel account-panel">
        <div class="account-hero">
          <div class="avatar xl">${initials(user.name)}</div>
          <div><div class="eyebrow">Account</div><h3>${esc(user.name)}</h3><p>${esc(user.title)}</p></div>
        </div>
        <form id="account-form" class="account-form">
          <div class="form-card"><div class="form-card-head"><h4>Profile details</h4><p>Personal details visible in the app.</p></div>
            <div class="form-grid two">
              <label>Full name<input name="name" value="${esc(user.name)}" required></label>
              <label>Title<input name="title" value="${esc(user.title||'')}"></label>
              <label>Email<input name="email" type="email" value="${esc(user.email)}" required></label>
              <label>Phone<input name="phone" value="${esc(user.phone||'')}"></label>
              <label>Address<input name="address" value="${esc(user.address||'')}"></label>
              <label>Date of birth<input name="dateOfBirth" type="date" value="${esc(user.dateOfBirth||'')}"></label>
            </div>
          </div>
          <div class="form-card"><div class="form-card-head"><h4>Sign-in details</h4><p>Your main account login and password.</p></div>
            <div class="form-grid two">
              <label>Password<input name="password" type="password" placeholder="Leave blank to keep current password"></label>
              <label>Basic info<textarea name="basicInfo">${esc(user.basicInfo||'')}</textarea></label>
            </div>
          </div>
          <div class="form-actions end"><button class="btn btn-secondary" type="button" data-action="logout">Log out</button><button class="btn btn-primary" type="submit">Save profile</button></div>
        </form>
      </section>
    </section>`;
}

function renderPage(user) {
  if (!canAccessTab(user, state.activeTab)) { state.activeTab = 'home'; saveState(); }
  switch (state.activeTab) {
    case 'home': return renderHome(user);
    case 'roster': return renderRoster(user);
    case 'inbox': return renderInbox(user);
    case 'clock': return renderClock(user);
    case 'clients': return renderClients();
    case 'team': return renderTeam();
    case 'docs': return renderDocs();
    case 'alerts': return renderAlerts(user);
    case 'account': return renderAccount(user);
    default: return renderHome(user);
  }
}

function renderShiftModal(existing = null) {
  const shift = existing || { clientId:'', customClient:'', date: state.rosterDate || todayISO(), start:'09:00', end:'13:00', location:'', notes:'', employeeIds:[], theme:'sage', status:'Published' };
  const selectedStaff = shift.employeeIds || [];
  const selectedNames = selectedStaff.map(id => userById(id)?.name).filter(Boolean);
  const selectedClient = clientById(shift.clientId);
  const selectedClientName = selectedClient?.name || '';
  return `
    <div class="modal-overlay show" id="modal-overlay">
      <div class="modal-sheet large shift-modal-sheet refined-shift-modal v120-shift-modal v129-shift-modal v130-shift-modal v134-shift-modal v136-shift-modal v141-shift-modal v146-shift-modal v148-shift-modal v150-shift-modal">
        <div class="modal-head shift-modal-head ${isDesktopAdminRosterView() ? 'v187-roster-modal-head' : ''}">
          <div class="v187-modal-head-left">
            ${isDesktopAdminRosterView() ? '<button type=\"button\" class=\"btn btn-secondary v187-modal-back\" data-action=\"close-modal\">← Back</button>' : ''}
            <div><div class="eyebrow">Roster</div><h3>${existing ? 'Edit shift' : 'Add shift'}</h3><p>Compact shift editor with cleaner spacing, smaller inputs and faster mobile entry.</p></div>
          </div>
          <button type="button" class="btn btn-secondary" data-action="close-modal">Close</button>
        </div>
        <form id="shift-form" class="modal-body stack-form shift-form-grid" data-shift-id="${existing?.id || ''}">
          <section class="client-select-card compact-staff-card v129-section-card v129-staff-card v130-staff-card floating-staff-select-card compact-client-theme-card">
            <div class="compact-client-theme-row">
              <div class="compact-client-field">
                <label class="staff-select-label" for="client-search-combo">Client</label>
                <div class="staff-combo-shell client-combo-shell" id="client-combo-shell" aria-expanded="false">
                  <input id="client-search-combo" class="search-input staff-search-input staff-combo-input client-combo-input" placeholder="Search client name" value="${esc(selectedClientName)}" autocomplete="off" autocapitalize="off" spellcheck="false" />
                  <button type="button" class="staff-combo-toggle" id="client-input-trigger" aria-label="Choose client" aria-expanded="false">
                    <span class="staff-chevron" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                  </button>
                </div>
              </div>
              <div class="compact-theme-field">
                <label class="staff-select-label" for="theme-input-trigger">Colour</label>
                <div class="compact-theme-shell" id="theme-combo-shell" aria-expanded="${state.previewThemeOpen ? 'true' : 'false'}">
                  <button type="button" class="compact-theme-trigger" id="theme-input-trigger" aria-label="Choose shift colour" aria-expanded="${state.previewThemeOpen ? 'true' : 'false'}">
                    <span class="compact-theme-trigger-dot" id="theme-trigger-dot" style="background:${shiftThemeOption(shift.theme).accent}"></span>
                    <span class="compact-theme-trigger-copy visually-hidden">
                      <strong id="theme-trigger-label">${esc(shiftThemeOption(shift.theme).label)}</strong>
                    </span>
                    <span class="staff-chevron compact-theme-chevron" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                  </button>
                  <div class="compact-theme-dropdown" id="theme-dropdown-panel" ${state.previewThemeOpen ? "" : "hidden"}>
                    <div class="compact-theme-grid" id="theme-check-grid">
                      ${SHIFT_THEME_OPTIONS.map(option => `
                        <label class="compact-theme-option ${shift.theme === option.key ? 'active' : ''}" style="--theme-accent:${option.accent};--theme-soft:${option.soft}" title="${esc(option.label)}">
                          <input type="radio" name="theme" value="${option.key}" ${shift.theme === option.key ? 'checked' : ''}>
                          <span class="compact-theme-swatch" aria-hidden="true"><span class="compact-theme-check">✓</span></span>
                        </label>
                      `).join('')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="staff-dropdown-panel floating-staff-dropdown client-dropdown-panel" id="client-dropdown-panel" hidden>
              <div class="check-grid compact-check-grid staff-results-grid client-results-grid" id="client-check-grid">
                ${state.clients.map(c=>`<label class="check-card compact-check-card client-check-card" data-name="${esc(c.name.toLowerCase())}"><input type="radio" name="clientId" value="${c.id}" ${shift.clientId===c.id?'checked':''}><span><strong>${esc(c.name)}</strong><small>${esc(c.address || c.notes || 'Client')}</small></span></label>`).join('')}
              </div>
              <div class="staff-dropdown-actions client-dropdown-actions"><button class="tiny-btn" type="button" id="cancel-client-picker">Cancel</button><button class="tiny-btn primary" type="button" id="done-client-picker">Done</button></div>
            </div>
          </section>
          <div class="shift-top-grid compact-modal-grid client-remaining-grid">
            <label>New client name<input name="customClient" value="${esc(shift.customClient || '')}" placeholder="Only if not listed"></label>
            <label class="picker-card date-picker-card">Date
              <div class="picker-shell">
                <div class="picker-visual"><strong data-display-for="date">${fmtUsDateDisplay(shift.date)}</strong><span class="picker-icon">${icon('calendar')}</span></div>
                <input class="native-picker-input native-date-input" name="date" type="date" value="${shift.date}" aria-label="Date">
              </div>
            </label>
            <label class="shift-grid-span-two">Location<input list="address-book" name="location" value="${esc(shift.location||'')}" placeholder="Type address or suburb"></label>
          </div>
          <section class="shift-time-card compact-time-card v129-section-card v129-time-card v130-time-card">
            <div class="shift-time-head">
              <div><h4>Shift time</h4><p>Simple start and end times.</p></div>
              <div class="hours-pill compact-hours-pill"><small>Hours</small><strong id="shift-hours-display">${fmtDuration(minsBetween(shift.start, shift.end))}</strong></div>
            </div>
            <div class="shift-time-grid compact-native-time-grid v130-time-grid">
              <label class="time-input-card picker-time-card"><span>Start</span><div class="picker-shell"><div class="picker-visual"><strong data-display-for="start">${fmtTimeDisplay(shift.start)}</strong><span class="picker-icon">${icon('clock')}</span></div><input class="native-picker-input native-time-input" name="start" type="time" step="900" value="${shift.start}" aria-label="Start time"></div></label>
              <label class="time-input-card picker-time-card"><span>End</span><div class="picker-shell"><div class="picker-visual"><strong data-display-for="end">${fmtTimeDisplay(shift.end)}</strong><span class="picker-icon">${icon('clock')}</span></div><input class="native-picker-input native-time-input" name="end" type="time" step="900" value="${shift.end}" aria-label="End time"></div></label>
            </div>
          </section>
          <section class="staff-select-card compact-staff-card v129-section-card v129-staff-card v130-staff-card floating-staff-select-card">
            <label class="staff-select-label" for="staff-search">Employees</label>
            <div class="staff-combo-shell" id="staff-combo-shell" aria-expanded="false">
              <input id="staff-search" class="search-input staff-search-input staff-combo-input" placeholder="Search employee name" value="${esc(selectedNames.join(', '))}" autocomplete="off" autocapitalize="off" spellcheck="false" />
              <button type="button" class="staff-combo-toggle" id="staff-input-trigger" aria-label="Choose employees" aria-expanded="false">
                <span class="staff-chevron" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              </button>
            </div>
            <div class="staff-dropdown-panel floating-staff-dropdown" id="staff-dropdown-panel" hidden>
              <div class="check-grid compact-check-grid staff-results-grid" id="staff-check-grid">
                ${state.users.filter(u=>u.status==='active'&&u.role==='employee').map(u=>`<label class="check-card compact-check-card" data-name="${esc(u.name.toLowerCase())}"><input type="checkbox" name="employeeIds" value="${u.id}" ${selectedStaff.includes(u.id)?'checked':''}><span><strong>${esc(u.name)}</strong><small>${esc(u.title)}</small></span></label>`).join('')}
              </div>
              <div class="staff-dropdown-actions"><button class="tiny-btn" type="button" id="cancel-staff-picker">Cancel</button><button class="tiny-btn primary" type="button" id="done-staff-picker">Done</button></div>
            </div>
          </section>
          <label class="shift-notes-label v129-section-card">Notes<textarea name="notes" placeholder="Site notes, access info, keys, contact details">${esc(shift.notes||'')}</textarea></label>
          <div class="form-actions end compact-shift-actions"><button type="button" class="btn btn-secondary shift-cancel-btn" data-action="close-modal">Cancel</button><button class="btn btn-primary shift-save-btn" type="submit">Save shift</button></div>
        </form>
      </div>
    </div>
  `;
}
function renderShiftDetailsModal(user, shift) {
  return `
    <div class="modal-overlay show" id="modal-overlay">
      <div class="modal-sheet">
        <div class="modal-head ${isDesktopAdminRosterView() ? 'v187-roster-modal-head' : ''}"><div class="v187-modal-head-left">${isDesktopAdminRosterView() ? '<button type=\"button\" class=\"btn btn-secondary v187-modal-back\" data-action=\"close-modal\">← Back</button>' : ''}<div><div class="eyebrow">Shift details</div><h3>${esc(clientNameForShift(shift))}</h3></div></div><button type="button" class="btn btn-secondary" data-action="close-modal">Close</button></div>
        <div class="modal-body details-list">
          <div class="detail-row"><small>Client</small><strong>${esc(clientNameForShift(shift))}</strong></div>
          <div class="detail-row"><small>Time</small><strong>${fmtDate(shift.date)} · ${fmtTime(shift.start)}–${fmtTime(shift.end)}</strong></div>
          <button class="detail-row button-row" data-action="open-directions" data-address="${esc(shift.location)}"><span><small>Address</small><strong>${esc(shift.location)}</strong></span><span class="detail-icon">${icon('directions')}</span></button>
          <div class="detail-row"><small>Location</small><strong>${esc(shift.location.split(',')[0])}</strong></div>
          <div class="detail-row"><small>Notes</small><strong>${esc(shift.notes || 'No notes')}</strong></div>
          <div class="form-actions end">
            ${user.role === 'employee' ? `<button class="btn btn-secondary" data-action="open-directions" data-address="${esc(shift.location)}">Directions</button><button class="btn btn-primary" data-action="start-shift" data-shift-id="${shift.id}">Start shift</button>` : `<button class="btn btn-primary" data-action="edit-shift" data-shift-id="${shift.id}">Edit shift</button>`}
          </div>
        </div>
      </div>
    </div>`;
}
function renderClientModal(client = null) {
  return `
    <div class="modal-overlay show"><div class="modal-sheet"><div class="modal-head"><div><div class="eyebrow">Clients</div><h3>${client ? 'Edit client' : 'Add'}</h3></div><button type="button" class="btn btn-secondary" data-action="close-modal">Close</button></div>
    <form id="client-form" class="modal-body stack-form" data-client-id="${client?.id || ''}">
      <label>Name<input name="name" value="${esc(client?.name || '')}" required></label>
      <label>Address<input list="address-book" name="address" value="${esc(client?.address || '')}"></label>
      <label>Phone<input name="phone" value="${esc(client?.phone || '')}"></label>
      <label>Email<input name="email" type="email" value="${esc(client?.email || '')}"></label>
      <label>Notes<textarea name="notes">${esc(client?.notes || '')}</textarea></label>
      <div class="form-actions end"><button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save client</button></div>
    </form></div></div>`;
}
function renderUserModal(user = null) {
  return `
    <div class="modal-overlay show"><div class="modal-sheet"><div class="modal-head"><div><div class="eyebrow">Team</div><h3>${user ? 'Edit user' : 'Add user'}</h3></div><button type="button" class="btn btn-secondary" data-action="close-modal">Close</button></div>
    <form id="user-form" class="modal-body stack-form" data-user-id="${user?.id || ''}">
      <div class="form-grid two">
        <label>Full name<input name="name" value="${esc(user?.name || '')}" required></label>
        <label>Title<input name="title" value="${esc(user?.title || '')}"></label>
        <label>Email<input name="email" type="email" value="${esc(user?.email || '')}" required></label>
        <label>Phone<input name="phone" value="${esc(user?.phone || '')}"></label>
        <label>Role<select name="role"><option value="employee" ${user?.role==='employee'?'selected':''}>Employee</option><option value="admin" ${user?.role==='admin'?'selected':''}>Admin</option></select></label>
        <label>Password<input name="password" type="password" placeholder="${user ? 'Leave blank to keep current password' : 'Set password'}"></label>
      </div>
      <div class="form-actions end"><button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save user</button></div>
    </form></div></div>`;
}
function renderManualRequestModal(user) {
  const options = shiftsForUser(user.id).map(s => `<option value="${s.id}">${esc(clientNameForShift(s))} · ${fmtDate(s.date)} · ${fmtTime(s.start)}–${fmtTime(s.end)}</option>`).join('');
  return `
    <div class="modal-overlay show"><div class="modal-sheet"><div class="modal-head"><div><div class="eyebrow">Time entry</div><h3>Missed or corrected time entry</h3></div><button type="button" class="btn btn-secondary" data-action="close-modal">Close</button></div>
      <form id="manual-form" class="modal-body stack-form">
        <div class="form-grid two">
          <label>Date<input name="date" type="date" value="${state.rosterDate}"></label>
          <label>Related shift<select name="relatedShiftId"><option value="">Choose shift</option>${options}</select></label>
          <label>Clock-in time<select name="start">${TIME_OPTIONS.map(t=>`<option value="${t}">${fmtTime(t)}</option>`).join('')}</select></label>
          <label>Clock-out time<select name="end">${TIME_OPTIONS.map(t=>`<option value="${t}">${fmtTime(t)}</option>`).join('')}</select></label>
        </div>
        <label>Custom related name<input name="relatedName" placeholder="New client or custom shift name"></label>
        <label>Location<input list="address-book" name="location" placeholder="Shift address"></label>
        <label>Shift notes<textarea name="notes" placeholder="Add the reason, missed clock details, extra time, or correction notes for admin approval."></textarea></label>
        <div class="form-actions end"><button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Send for approval</button></div>
      </form>
    </div>`;
}
function renderModal(user) {
  if (!state.modal) return '';
  if (state.modal.type === 'shift') return renderShiftModal(state.modal.data.shift || null);
  if (state.modal.type === 'shift-details') return renderShiftDetailsModal(user, state.modal.data.shift);
  if (state.modal.type === 'client') return renderClientModal(state.modal.data.client || null);
  if (state.modal.type === 'user') return renderUserModal(state.modal.data.user || null);
  if (state.modal.type === 'manual') return renderManualRequestModal(user);
  return '';
}

function render() {
  const user = currentUser();
  if (!user) {
    app.innerHTML = renderLogin();
    return;
  }
  app.innerHTML = `${topShell(user, renderPage(user))}<datalist id="address-book">${[...new Set([...ADDRESS_BOOK, ...state.clients.map(c=>c.address).filter(Boolean), ...state.shifts.map(s=>s.location).filter(Boolean)])].map(a=>`<option value="${esc(a)}"></option>`).join('')}</datalist>${state.uiMessage && !state.modal && !state.showMoreMenu && !(state.activeTab === 'inbox' && state.mobileThreadOpen) ? `<div class="toast">${esc(state.uiMessage)}</div>` : ''}`;
  requestAnimationFrame(() => {
    wireInteractiveHelpers();
    if (state.postRenderScrollTarget && typeof document.getElementById === 'function') {
      const targetId = state.postRenderScrollTarget;
      state.postRenderScrollTarget = null;
      const node = document.getElementById(targetId);
      if (node && typeof node.scrollIntoView === 'function') {
        node.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (!PREVIEW_MODE) saveState();
    }
  });
}

function setTab(tab) { const user = currentUser(); if (user && !canAccessTab(user, tab)) { setMessage('Only admin can open that section.'); return; } const previousTab = state.activeTab; state.activeTab = tab; state.showMoreMenu = false; state.showChatStarter = false; state.showAttachmentSheet = false; state.composerAttachments = []; if (tab !== 'inbox') state.mobileThreadOpen = false; if (tab === 'home') { state.rosterDate = todayISO(); state.rosterWeekAnchor = todayISO(); } if (tab === 'roster' && previousTab !== 'roster') { state.rosterDate = todayISO(); state.rosterWeekAnchor = todayISO(); } saveState(); render(); }
function moveRoster(days) { const anchor = rosterWeekBase(); const currentWeekStart = startOfWeek(anchor); const dayOffset = Math.max(0, isoDayDiff(state.rosterDate, currentWeekStart)); const nextWeekStart = addDays(currentWeekStart, days); state.rosterWeekAnchor = nextWeekStart; state.rosterDate = addDays(nextWeekStart, Math.min(dayOffset, 6)); saveState(); render(); }
function openDirections(address) { if (address) window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank'); }
function openThread(threadId) { state.selectedThreadId = threadId; state.mobileThreadOpen = true; state.showChatStarter = false; state.showAttachmentSheet = false; saveState(); render(); }

function submitLogin(form) {
  const email = form.querySelector('#login-email')?.value || '';
  const password = form.querySelector('#login-password')?.value || '';
  const role = state.loginRole || 'admin';
  if (!login(email, password, role)) {
    setMessage('Incorrect email, password, or role selection.');
    return false;
  }
  render();
  return true;
}
function startShift(shiftId) {
  const user = currentUser();
  const shift = shiftById(shiftId);
  if (!user || !shift) return false;
  const active = activeClock(user.id);
  if (active && active.shiftId !== shift.id) { setMessage('Clock out of the current shift first.'); return false; }
  if (!active) {
    const now = new Date();
    state.clockRecords.unshift({ id: uid('clock'), userId: user.id, shiftId: shift.id, clientId: shift.clientId, date: shift.date, clockIn: now.toISOString(), clockOut: null, location: shift.location, source: 'roster' });
    state.alerts.unshift({ id: uid('alert'), role: 'admin', text: `${user.name} clocked in for ${clientNameForShift(shift)}.`, createdAt: now.toISOString() });
  }
  state.activeTab = 'clock';
  state.showMoreMenu = false;
  saveState();
  render();
  return true;
}
function clockOut() {
  const user = currentUser();
  const active = activeClock(user.id);
  if (!active) return;
  const finishedAt = new Date().toISOString();
  active.clockOut = finishedAt;
  state.clockApprovals = state.clockApprovals || [];
  const shift = active.shiftId ? shiftById(active.shiftId) : null;
  state.clockApprovals.unshift({
    id: uid('approval'),
    userId: active.userId,
    shiftId: active.shiftId || null,
    clientId: active.clientId || null,
    clientName: shift ? clientNameForShift(shift) : (clientById(active.clientId)?.name || 'Shift'),
    date: active.date,
    clockIn: active.clockIn,
    clockOut: active.clockOut,
    location: active.location || shift?.location || '',
    submittedAt: finishedAt,
    status: 'pending',
    source: 'clock-submitted'
  });
  state.clockRecords = state.clockRecords.filter(r => r.id !== active.id);
  state.alerts.unshift({ id: uid('alert'), role: 'admin', text: `${user.name} submitted a clock record for approval.`, createdAt: finishedAt });
  saveState();
  render();
  setMessage('Shift sent to admin for approval.');
}
function approveClockApproval(id) {
  const approval = (state.clockApprovals || []).find(r => r.id === id);
  if (!approval) return;
  approval.status = 'approved';
  state.clockRecords.unshift({
    id: uid('clock'),
    userId: approval.userId,
    shiftId: approval.shiftId || null,
    clientId: approval.clientId || null,
    date: approval.date,
    clockIn: approval.clockIn,
    clockOut: approval.clockOut,
    location: approval.location || '',
    source: 'clock-approved'
  });
  state.alerts.unshift({ id: uid('alert'), role: 'employee', text: `Your clock record for ${fmtDate(approval.date)} was approved.`, createdAt: new Date().toISOString() });
  saveState(); render();
}
function declineClockApproval(id) {
  const approval = (state.clockApprovals || []).find(r => r.id === id);
  if (!approval) return;
  approval.status = 'declined';
  state.alerts.unshift({ id: uid('alert'), role: 'employee', text: `Your clock record for ${fmtDate(approval.date)} needs review.`, createdAt: new Date().toISOString() });
  saveState(); render();
}

function approveRequest(id) {
  const req = state.manualRequests.find(r=>r.id===id);
  if (!req) return;
  req.status = 'approved';
  const shift = req.relatedShiftId ? shiftById(req.relatedShiftId) : null;
  state.clockRecords.unshift({ id: uid('clock'), userId: req.userId, shiftId: req.relatedShiftId || null, clientId: shift?.clientId || null, date: req.date, clockIn: `${req.date}T${req.start}:00`, clockOut: `${req.date}T${req.end}:00`, location: req.location, source: 'manual-approved' });
  state.alerts.unshift({ id: uid('alert'), role: 'employee', text: `Your manual time entry for ${fmtDate(req.date)} was approved.`, createdAt: new Date().toISOString() });
  saveState(); render();
}
function declineRequest(id) { const req = state.manualRequests.find(r=>r.id===id); if (!req) return; req.status='declined'; saveState(); render(); }

function parseClientFile(file) {
  const reader = new FileReader();
  reader.onload = event => {
    try {
      const data = event.target.result;
      const workbook = XLSX.read(data, { type: file.name.match(/\.csv|\.tsv$/i) ? 'binary' : 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      let added = 0, updated = 0;
      rows.forEach(row => {
        const normalized = Object.fromEntries(Object.entries(row).map(([k,v]) => [String(k).trim().toLowerCase(), String(v || '').trim()]));
        const name = normalized.name || normalized.client || normalized['client name'] || normalized.company || '';
        if (!name) return;
        const address = normalized.address || normalized.location || '';
        const phone = normalized.phone || normalized.mobile || '';
        const email = normalized.email || '';
        const notes = normalized.notes || normalized.note || '';
        let existing = state.clients.find(c => c.name.toLowerCase() === name.toLowerCase() || (email && c.email.toLowerCase() === email.toLowerCase()));
        if (existing) {
          existing.address = address || existing.address;
          existing.phone = phone || existing.phone;
          existing.email = email || existing.email;
          existing.notes = notes || existing.notes;
          updated += 1;
        } else {
          state.clients.push({ id: uid('client'), name, address, phone, email, notes });
          added += 1;
        }
      });
      saveState(); render(); setMessage(`Imported ${added} new client${added===1?'':'s'}${updated ? ` and updated ${updated}` : ''}.`);
    } catch (error) {
      console.error(error);
      setMessage('That client file could not be read.');
    }
  };
  if (/\.csv|\.tsv$/i.test(file.name)) reader.readAsBinaryString(file); else reader.readAsArrayBuffer(file);
}

// Global event delegation
window.addEventListener('click', event => {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (!action) return;
  if (action !== 'open-directions') event.preventDefault();
  switch (action) {
    case 'set-login-role':
      state.loginRole = btn.dataset.role; saveState(); render(); break;
    case 'set-tab': setTab(btn.dataset.tab); break;
    case 'scroll-home-section': { const section = document.getElementById(btn.dataset.target || ''); if (section && typeof section.scrollIntoView === 'function') section.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
    case 'open-pending-approvals': { const user = currentUser(); state.activeTab = 'clock'; state.showMoreMenu = false; state.showChatStarter = false; state.showAttachmentSheet = false; state.composerAttachments = []; state.mobileThreadOpen = false; state.postRenderScrollTarget = user?.role === 'admin' ? 'admin-pending-approvals' : 'employee-pending-approvals'; saveState(); render(); break; }
    case 'open-more': state.showMoreMenu = true; saveState(); render(); break;
    case 'close-more': state.showMoreMenu = false; saveState(); render(); break;
    case 'toggle-chat-starter': state.showChatStarter = !state.showChatStarter; saveState(); render(); break;
    case 'message-admin': openDirectMessage('u1'); break;
    case 'open-team-chat': state.selectedThreadId = 'team-all'; state.activeTab = 'inbox'; state.mobileThreadOpen = true; state.showChatStarter = false; saveState(); render(); break;
    case 'open-chat-user': openDirectMessage(btn.dataset.userId); break;
    case 'toggle-attachment-sheet': state.showAttachmentSheet = !state.showAttachmentSheet; saveState(); render(); break;
    case 'pick-attachment': { openAttachmentPicker(btn.dataset.kind || 'file'); break; }
    case 'remove-attachment': { const idx = Number(btn.dataset.index); if (!Number.isNaN(idx)) { state.composerAttachments.splice(idx,1); saveState(); render(); } break; }
    case 'logout': logout(); break;
    case 'move-roster': moveRoster(Number(btn.dataset.offset || 0)); break;
    case 'set-roster-date': state.rosterDate = btn.dataset.date; saveState(); render(); break;
    case 'open-clock-shift': state.activeTab = 'roster'; if (btn.dataset.date) { state.rosterDate = btn.dataset.date; state.rosterWeekAnchor = btn.dataset.date; } saveState(); render(); break;
    case 'open-add-shift': openModal('shift'); break;
    case 'edit-shift': openModal('shift', { shift: structuredClone(shiftById(btn.dataset.shiftId)) }); break;
    case 'open-shift': openModal('shift-details', { shift: shiftById(btn.dataset.shiftId) }); break;
    case 'close-modal': closeModal(); break;
    case 'start-shift': if (startShift(btn.dataset.shiftId)) closeModal(); break;
    case 'clock-out': clockOut(); break;
    case 'open-manual-request': openModal('manual'); break;
    case 'approve-request': approveRequest(btn.dataset.requestId); break;
    case 'approve-clock-approval': approveClockApproval(btn.dataset.approvalId); break;
    case 'decline-clock-approval': declineClockApproval(btn.dataset.approvalId); break;
    case 'decline-request': declineRequest(btn.dataset.requestId); break;
    case 'open-directions': openDirections(btn.dataset.address); break;
    case 'open-thread': openThread(btn.dataset.threadId); break;
    case 'back-inbox': state.mobileThreadOpen = false; saveState(); render(); break;
    case 'import-clients': document.getElementById('client-import-input').click(); break;
    case 'open-client-modal': openModal('client'); break;
    case 'edit-client': openModal('client', { client: structuredClone(state.clients.find(c=>c.id===btn.dataset.clientId)) }); break;
    case 'open-user-modal': openModal('user'); break;
    case 'edit-user': openModal('user', { user: structuredClone(state.users.find(u=>u.id===btn.dataset.userId)) }); break;
    case 'archive-user': {
      const u = state.users.find(x=>x.id===btn.dataset.userId); if (u) u.status='archived'; saveState(); render(); break; }
    case 'restore-user': {
      const u = state.users.find(x=>x.id===btn.dataset.userId); if (u) u.status='active'; saveState(); render(); break; }
    case 'select-all-staff': {
      document.querySelectorAll('#shift-form input[name="employeeIds"]').forEach(el => el.checked = true);
      syncStaffPreview();
      break; }
    case 'clear-all-staff': {
      document.querySelectorAll('#shift-form input[name="employeeIds"]').forEach(el => el.checked = false);
      syncStaffPreview();
      break; }
    case 'delete-doc': {
      state.documents = state.documents.filter(d => d.id !== btn.dataset.docId); saveState(); render(); break; }
  }
});

window.addEventListener('submit', event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();
  if (form.id === 'login-form') {
    submitLogin(form); return;
  }
  if (form.id === 'message-form') {
    const input = form.querySelector('#message-input');
    const text = input.value.trim();
    const attachments = [...(state.composerAttachments || [])];
    if (!text && !attachments.length) return;
    const thread = state.threads.find(t=>t.id===state.selectedThreadId);
    const user = currentUser();
    thread.messages.push({ id: uid('msg'), authorId: user.id, text, attachments, createdAt: new Date().toISOString() });
    input.value='';
    state.composerAttachments = [];
    state.showAttachmentSheet = false;
    saveState(); render(); return;
  }
  if (form.id === 'client-form') {
    const id = form.dataset.clientId;
    const payload = Object.fromEntries(new FormData(form).entries());
    if (id) {
      Object.assign(state.clients.find(c=>c.id===id), payload);
      setMessage('Client updated.');
    } else {
      state.clients.push({ id: uid('client'), ...payload });
      setMessage('Client added.');
    }
    saveState(); closeModal(); return;
  }
  if (form.id === 'user-form') {
    const id = form.dataset.userId;
    const payload = Object.fromEntries(new FormData(form).entries());
    if (id) {
      const user = state.users.find(u=>u.id===id);
      const currentPassword = user.password;
      Object.assign(user, payload);
      user.password = payload.password ? String(payload.password) : currentPassword;
      setMessage('User updated.');
    } else {
      state.users.push({ id: uid('user'), status:'active', basicInfo:'', address:'', dateOfBirth:'', password: payload.password || 'staff123', ...payload });
      setMessage('User added.');
    }
    saveState(); closeModal(); return;
  }
  if (form.id === 'shift-form') {
    const id = form.dataset.shiftId;
    const fd = new FormData(form);
    const employeeIds = fd.getAll('employeeIds');
    const start = String(fd.get('start') || '').trim();
    const end = String(fd.get('end') || '').trim();
    const clientId = String(fd.get('clientId') || '').trim();
    const customClient = String(fd.get('customClient') || '').trim();
    let finalClientId = clientId;
    if (!finalClientId && customClient) {
      const existing = state.clients.find(c => c.name.toLowerCase() === customClient.toLowerCase());
      if (existing) finalClientId = existing.id;
      else {
        const created = { id: uid('client'), name: customClient, address: String(fd.get('location')||''), phone:'', email:'', notes:'' };
        state.clients.push(created);
        finalClientId = created.id;
      }
    }
    const payload = { clientId: finalClientId, date: String(fd.get('date')||''), start, end, location: String(fd.get('location')||''), notes: String(fd.get('notes')||''), employeeIds, theme: String(fd.get('theme') || 'sage'), status: 'Published' };
    if (id) Object.assign(state.shifts.find(s=>s.id===id), payload);
    else state.shifts.push({ id: uid('shift'), ...payload });
    saveState(); closeModal(); return;
  }
  if (form.id === 'doc-form') {
    const fd = new FormData(form);
    const file = fd.get('file');
    const name = file && file.name ? file.name : 'document';
    state.documents.unshift({ id: uid('doc'), userId: String(fd.get('userId')||currentUser().id), title: String(fd.get('title')||name), type: String(fd.get('type')||'Document'), note: String(fd.get('note')||''), name, uploadedAt: new Date().toISOString() });
    saveState(); render(); setMessage('Document saved.'); return;
  }
  if (form.id === 'manual-form') {
    const fd = new FormData(form);
    const user = currentUser();
    const relatedShiftId = String(fd.get('relatedShiftId')||'');
    const relatedShift = shiftById(relatedShiftId);
    state.manualRequests.unshift({
      id: uid('manual'), userId: user.id, status: 'pending', date: String(fd.get('date')||''), start: String(fd.get('start')||''), end: String(fd.get('end')||''), relatedShiftId: relatedShiftId || null,
      relatedName: (String(fd.get('relatedName') || '').trim() || (relatedShift ? clientNameForShift(relatedShift) : '')),
      location: String(fd.get('location')||''), notes: String(fd.get('notes')||'')
    });
    state.alerts.unshift({ id: uid('alert'), role: 'admin', text: `${user.name} sent a manual time entry for approval.`, createdAt: new Date().toISOString() });
    saveState(); closeModal(); return;
  }
  if (form.id === 'account-form') {
    const user = currentUser();
    const fd = new FormData(form);
    user.name = String(fd.get('name')||user.name);
    user.title = String(fd.get('title')||'');
    user.email = String(fd.get('email')||user.email);
    user.phone = String(fd.get('phone')||'');
    user.address = String(fd.get('address')||'');
    user.dateOfBirth = String(fd.get('dateOfBirth')||'');
    user.basicInfo = String(fd.get('basicInfo')||'');
    const newPassword = String(fd.get('password')||'').trim();
    if (newPassword) user.password = newPassword;
    saveState(); setMessage('Profile saved.'); return render();
  }
});

const clientImportInput = document.getElementById('client-import-input');
if (clientImportInput) clientImportInput.addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (file) parseClientFile(file);
  event.target.value = '';
});

window.addEventListener('click', event => {
  if (event.target.id === 'more-overlay') { state.showMoreMenu = false; saveState(); render(); }
  if (event.target.closest && !event.target.closest('.chat-starter-sheet') && !event.target.closest('[data-action="toggle-chat-starter"]') && state.showChatStarter && event.target.closest('.inbox-list-panel')) { state.showChatStarter = false; saveState(); render(); return; }
  if (event.target.id === 'modal-overlay') { closeModal(); }
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (state.modal) { closeModal(); return; }
    if (state.showMoreMenu) { state.showMoreMenu = false; saveState(); render(); }
  }
});


function syncStaffPreview() {
  const checked = [...document.querySelectorAll('#shift-form input[name="employeeIds"]:checked')];
  const inputField = document.getElementById('staff-search');
  if (inputField) {
    const names = checked.map(el => el.closest('.check-card')?.querySelector('strong')?.textContent || '').filter(Boolean);
    const count = names.length;
    const displayValue = count ? `${count} employee${count === 1 ? '' : 's'} selected` : '';
    inputField.dataset.selectedDisplay = displayValue;
    inputField.dataset.selectedNames = names.join(', ');
    if (document.getElementById('staff-dropdown-panel')?.hidden) {
      inputField.value = displayValue;
    }
    inputField.title = names.join(', ');
  }
}

function openAttachmentPicker(kind = 'file') {
  const picker = document.getElementById('chat-attachment-input') || (() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.id = 'chat-attachment-input';
    input.hidden = true;
    document.body.appendChild(input);
    return input;
  })();
  picker.accept = kind === 'image' ? 'image/*' : (kind === 'video' ? 'video/*' : '*/*');
  picker.onchange = () => {
    const files = [...(picker.files || [])].map(file => ({ name: file.name, type: file.type, size: file.size }));
    if (files.length) {
      state.composerAttachments = [...(state.composerAttachments || []), ...files];
      state.showAttachmentSheet = false;
      saveState();
      render();
    }
    picker.value = '';
  };
  picker.click();
}
function wireInteractiveHelpers() {
  if (window.__earthrosterClockInterval) {
    clearInterval(window.__earthrosterClockInterval);
    window.__earthrosterClockInterval = null;
  }
  const bindLiveClock = () => {
    const liveOutputs = [...document.querySelectorAll('.live-clock-output[data-clock-in]')];
    if (!liveOutputs.length) return;
    const update = () => {
      liveOutputs.forEach(node => {
        node.textContent = node.dataset.format === 'clock-face' ? fmtLiveClockFaceFromIso(node.dataset.clockIn) : fmtLiveDurationFromIso(node.dataset.clockIn, true);
      });
    };
    update();
    window.__earthrosterClockInterval = window.setInterval(update, 1000);
  };
  const staffSearch = document.getElementById('staff-search');
  const staffPanel = document.getElementById('staff-dropdown-panel');
  const staffTrigger = document.getElementById('staff-input-trigger');
  const staffCombo = document.getElementById('staff-combo-shell');
  const staffDone = document.getElementById('done-staff-picker');
  const staffCancel = document.getElementById('cancel-staff-picker');
  const clientSearchCombo = document.getElementById('client-search-combo');
  const clientPanel = document.getElementById('client-dropdown-panel');
  const clientTrigger = document.getElementById('client-input-trigger');
  const clientCombo = document.getElementById('client-combo-shell');
  const clientDone = document.getElementById('done-client-picker');
  const clientCancel = document.getElementById('cancel-client-picker');
  const themePanel = document.getElementById('theme-dropdown-panel');
  const themeTrigger = document.getElementById('theme-input-trigger');
  const themeCombo = document.getElementById('theme-combo-shell');
  const themeLabel = document.getElementById('theme-trigger-label');
  const themeDot = document.getElementById('theme-trigger-dot');
  let staffDraftSelection = [];
  let staffDraftQuery = '';
  let clientDraftSelection = '';
  let clientDraftQuery = '';
  const syncPickerDisplays = () => {
    const dateValue = document.querySelector('#shift-form [name="date"]')?.value || '';
    const startValue = document.querySelector('#shift-form [name="start"]')?.value || '';
    const endValue = document.querySelector('#shift-form [name="end"]')?.value || '';
    const dateNode = document.querySelector('[data-display-for="date"]');
    const startNode = document.querySelector('[data-display-for="start"]');
    const endNode = document.querySelector('[data-display-for="end"]');
    if (dateNode) dateNode.textContent = fmtUsDateDisplay(dateValue);
    if (startNode) startNode.textContent = fmtTimeDisplay(startValue);
    if (endNode) endNode.textContent = fmtTimeDisplay(endValue);
  };
  const syncHours = () => {
    const start = document.querySelector('#shift-form [name="start"]')?.value || '00:00';
    const end = document.querySelector('#shift-form [name="end"]')?.value || '00:00';
    const out = document.getElementById('shift-hours-display');
    if (out) out.textContent = fmtDuration(minsBetween(start, end));
    syncPickerDisplays();
  };
  const checkedStaffIds = () => [...document.querySelectorAll('#shift-form input[name="employeeIds"]:checked')].map(el => el.value);
  const applyCheckedStaff = (ids) => {
    document.querySelectorAll('#shift-form input[name="employeeIds"]').forEach(el => {
      el.checked = ids.includes(el.value);
    });
    syncStaffPreview();
  };
  const selectedStaffNames = () => [...document.querySelectorAll('#shift-form input[name="employeeIds"]:checked')].map(el => el.closest('.check-card')?.querySelector('strong')?.textContent || '').filter(Boolean);
  const applyStaffQuery = (raw = '') => {
    if (!staffSearch) return;
    const q = raw.trim().toLowerCase();
    document.querySelectorAll('#staff-check-grid .check-card').forEach(card => {
      const name = card.dataset.name || '';
      card.style.display = !q || name.includes(q) ? '' : 'none';
    });
  };
  const syncStaffInput = (opts = {}) => {
    if (!staffSearch) return;
    const names = selectedStaffNames();
    const count = names.length;
    const displayValue = count ? `${count} employee${count === 1 ? '' : 's'} selected` : '';
    staffSearch.dataset.selectedDisplay = displayValue;
    staffSearch.dataset.selectedNames = names.join(', ');
    staffSearch.placeholder = 'Search employee name';
    if (opts.open) {
      staffSearch.value = staffDraftQuery || '';
    } else {
      staffSearch.value = displayValue;
    }
    staffSearch.title = names.join(', ');
  };
  const resetStaffFilter = () => {
    staffDraftQuery = '';
    applyStaffQuery('');
  };
  const toggleStaff = (open, opts = {}) => {
    if (!staffPanel || !staffTrigger || !staffCombo) return;
    const nextOpen = typeof open === 'boolean' ? open : staffPanel.hidden;
    if (nextOpen) {
      staffDraftSelection = checkedStaffIds();
      staffDraftQuery = '';
    }
    if (!nextOpen && opts.revert) applyCheckedStaff(staffDraftSelection);
    staffPanel.hidden = !nextOpen;
    staffTrigger.setAttribute('aria-expanded', String(nextOpen));
    staffCombo.setAttribute('aria-expanded', String(nextOpen));
    syncStaffInput({ open: nextOpen });
    if (!nextOpen) {
      resetStaffFilter();
      staffSearch?.blur();
    } else {
      applyStaffQuery(staffDraftQuery);
      window.setTimeout(() => staffSearch?.focus(), 0);
    }
  };
  const checkedClientId = () => document.querySelector('#shift-form input[name="clientId"]:checked')?.value || '';
  const applyCheckedClient = (id) => {
    document.querySelectorAll('#shift-form input[name="clientId"]').forEach(el => {
      el.checked = !!id && el.value === id;
    });
    syncClientInput({ open: false });
  };
  const selectedClientName = () => document.querySelector('#shift-form input[name="clientId"]:checked')?.closest('.check-card')?.querySelector('strong')?.textContent || '';
  const checkedThemeKey = () => document.querySelector('#shift-form input[name="theme"]:checked')?.value || 'sage';
  const applyCheckedTheme = (key) => {
    document.querySelectorAll('#shift-form input[name="theme"]').forEach(el => {
      el.checked = el.value === key;
      el.closest('.compact-theme-option')?.classList.toggle('active', el.value === key);
    });
    syncThemeInput();
  };
  const syncThemeInput = () => {
    const option = shiftThemeOption(checkedThemeKey());
    if (themeLabel) themeLabel.textContent = option.label;
    if (themeDot) themeDot.style.background = option.accent;
    document.querySelectorAll('#theme-check-grid .compact-theme-option').forEach(card => {
      const input = card.querySelector('input[name="theme"]');
      card.classList.toggle('active', !!input?.checked);
    });
  };
  const applyClientQuery = (raw = '') => {
    if (!clientSearchCombo) return;
    const q = raw.trim().toLowerCase();
    document.querySelectorAll('#client-check-grid .check-card').forEach(card => {
      const name = card.dataset.name || '';
      card.style.display = !q || name.includes(q) ? '' : 'none';
    });
  };
  const syncClientInput = (opts = {}) => {
    if (!clientSearchCombo) return;
    const name = selectedClientName();
    clientSearchCombo.dataset.selectedDisplay = name;
    clientSearchCombo.dataset.selectedName = name;
    clientSearchCombo.placeholder = 'Search client name';
    if (opts.open) {
      clientSearchCombo.value = clientDraftQuery || '';
    } else {
      clientSearchCombo.value = name;
    }
    clientSearchCombo.title = name;
  };
  const resetClientFilter = () => {
    clientDraftQuery = '';
    applyClientQuery('');
  };
  const toggleClient = (open, opts = {}) => {
    if (!clientPanel || !clientTrigger || !clientCombo) return;
    const nextOpen = typeof open === 'boolean' ? open : clientPanel.hidden;
    if (nextOpen) {
      clientDraftSelection = checkedClientId();
      clientDraftQuery = '';
      toggleTheme(false);
    }
    if (!nextOpen && opts.revert) applyCheckedClient(clientDraftSelection);
    clientPanel.hidden = !nextOpen;
    clientTrigger.setAttribute('aria-expanded', String(nextOpen));
    clientCombo.setAttribute('aria-expanded', String(nextOpen));
    syncClientInput({ open: nextOpen });
    if (!nextOpen) {
      resetClientFilter();
      clientSearchCombo?.blur();
    } else {
      applyClientQuery(clientDraftQuery);
      window.setTimeout(() => clientSearchCombo?.focus(), 0);
    }
  };
  const toggleTheme = (open) => {
    if (!themePanel || !themeTrigger || !themeCombo) return;
    const nextOpen = typeof open === 'boolean' ? open : themePanel.hidden;
    if (nextOpen) toggleClient(false);
    themePanel.hidden = !nextOpen;
    themeTrigger.setAttribute('aria-expanded', String(nextOpen));
    themeCombo.setAttribute('aria-expanded', String(nextOpen));
  };
  if (staffTrigger && !staffTrigger.dataset.bound) {
    staffTrigger.dataset.bound = '1';
    staffTrigger.addEventListener('click', () => toggleStaff());
  }
  if (staffSearch && !staffSearch.dataset.bound) {
    staffSearch.dataset.bound = '1';
    const openFromInput = () => {
      if (staffPanel?.hidden) {
        const currentDisplay = staffSearch.dataset.selectedDisplay || '';
        const typedValue = staffSearch.value === currentDisplay ? '' : staffSearch.value;
        toggleStaff(true);
        staffDraftQuery = typedValue;
        staffSearch.value = typedValue;
        applyStaffQuery(staffDraftQuery);
      }
    };
    staffSearch.addEventListener('click', openFromInput);
    staffSearch.addEventListener('focus', openFromInput);
    staffSearch.addEventListener('input', () => {
      if (staffPanel?.hidden) {
        toggleStaff(true);
      }
      staffDraftQuery = staffSearch.value;
      applyStaffQuery(staffDraftQuery);
    });
  }
  if (clientTrigger && !clientTrigger.dataset.bound) {
    clientTrigger.dataset.bound = '1';
    clientTrigger.addEventListener('click', () => toggleClient());
  }
  if (themeTrigger && !themeTrigger.dataset.bound) {
    themeTrigger.dataset.bound = '1';
    themeTrigger.addEventListener('click', (event) => {
      event.preventDefault();
      toggleTheme();
    });
  }
  if (clientSearchCombo && !clientSearchCombo.dataset.bound) {
    clientSearchCombo.dataset.bound = '1';
    const openClientFromInput = () => {
      if (clientPanel?.hidden) {
        const currentDisplay = clientSearchCombo.dataset.selectedDisplay || '';
        const typedValue = clientSearchCombo.value === currentDisplay ? '' : clientSearchCombo.value;
        toggleClient(true);
        clientDraftQuery = typedValue;
        clientSearchCombo.value = typedValue;
        applyClientQuery(clientDraftQuery);
      }
    };
    clientSearchCombo.addEventListener('click', openClientFromInput);
    clientSearchCombo.addEventListener('focus', openClientFromInput);
    clientSearchCombo.addEventListener('input', () => {
      if (clientPanel?.hidden) {
        toggleClient(true);
      }
      clientDraftQuery = clientSearchCombo.value;
      applyClientQuery(clientDraftQuery);
    });
  }
  if (staffDone && !staffDone.dataset.bound) {
    staffDone.dataset.bound = '1';
    staffDone.addEventListener('click', () => {
      syncStaffPreview();
      toggleStaff(false);
    });
  }
  if (staffCancel && !staffCancel.dataset.bound) {
    staffCancel.dataset.bound = '1';
    staffCancel.addEventListener('click', () => toggleStaff(false, { revert: true }));
  }
  if (clientDone && !clientDone.dataset.bound) {
    clientDone.dataset.bound = '1';
    clientDone.addEventListener('click', () => toggleClient(false));
  }
  if (clientCancel && !clientCancel.dataset.bound) {
    clientCancel.dataset.bound = '1';
    clientCancel.addEventListener('click', () => toggleClient(false, { revert: true }));
  }
  document.querySelectorAll('#shift-form input[name="employeeIds"]').forEach(el => {
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('change', () => {
      syncStaffPreview();
    });
  });
  document.querySelectorAll('#shift-form input[name="clientId"]').forEach(el => {
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('change', () => {
      syncClientInput({ open: !clientPanel?.hidden });
    });
  });
  document.querySelectorAll('#shift-form input[name="theme"]').forEach(el => {
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('change', () => {
      applyCheckedTheme(el.value);
      toggleTheme(false);
    });
  });
  document.querySelectorAll('#shift-form [name="date"], #shift-form [name="start"], #shift-form [name="end"]').forEach(el => {
    if (el.dataset.boundHours) return;
    el.dataset.boundHours = '1';
    el.addEventListener('change', syncHours);
    el.addEventListener('input', syncHours);
  });
  document.querySelectorAll('.picker-shell').forEach(shell => {
    if (shell.dataset.boundPicker) return;
    shell.dataset.boundPicker = '1';
    const input = shell.querySelector('.native-picker-input');
    const visual = shell.querySelector('.picker-visual');
    if (!input || !visual) return;
    visual.addEventListener('click', () => {
      if (typeof input.showPicker === 'function') input.showPicker();
      else { input.focus(); input.click(); }
    });
  });
  syncHours();
  syncPickerDisplays();
  syncStaffInput({ open: false });
  syncStaffPreview();
  syncClientInput({ open: false });
  syncThemeInput();
  if (state.previewStaffOpen) toggleStaff(true);
  if (state.previewClientOpen) toggleClient(true);
  if (state.previewThemeOpen) toggleTheme(true);
  bindLiveClock();
  const threadSearch = document.getElementById('thread-search');
  if (threadSearch && !threadSearch.dataset.bound) {
    threadSearch.dataset.bound = '1';
    threadSearch.addEventListener('input', () => {
      const q = threadSearch.value.trim().toLowerCase();
      document.querySelectorAll('.modern-thread-list .thread-row').forEach(card => {
        const hay = card.textContent.toLowerCase();
        card.style.display = !q || hay.includes(q) ? '' : 'none';
      });
    });
  }
  const clientSearch = document.getElementById('client-search');
  if (clientSearch && !clientSearch.dataset.bound) {
    clientSearch.dataset.bound = '1';
    clientSearch.addEventListener('input', () => {
      const q = clientSearch.value.trim().toLowerCase();
      document.querySelectorAll('.modern-client-card').forEach(card => {
        const hay = card.textContent.toLowerCase();
        card.style.display = !q || hay.includes(q) ? '' : 'none';
      });
    });
  }
}

// URL preview routing
(function applyPreviewFromQuery() {
  const raw = globalThis.__EARTHROSTER_QUERY || globalThis.location?.search || '';
  const params = new URLSearchParams(raw.startsWith('?') ? raw : `?${raw}`);
  const tab = params.get('tab');
  const preview = params.get('preview');
  if (tab) state.activeTab = tab;
  if (preview === 'calendar-admin' && !currentUser()) { state.currentUserId = 'u1'; state.activeTab = 'roster'; state.rosterDate = todayISO(); state.rosterWeekAnchor = todayISO(); }
  if (preview === 'calendar-employee' && !currentUser()) { state.currentUserId = 'u2'; state.activeTab = 'roster'; state.rosterDate = todayISO(); state.rosterWeekAnchor = todayISO(); }
  if (preview === 'staffdone' && !currentUser()) { state.currentUserId = 'u1'; state.activeTab = 'roster'; }
  if (preview === 'home-admin' && !currentUser()) { state.currentUserId = 'u1'; state.activeTab = 'home'; state.rosterDate = todayISO(); state.rosterWeekAnchor = todayISO(); }
  if (preview === 'home-employee' && !currentUser()) { const nextShift = state.shifts.find(s => s.employeeIds.includes('u2')) || state.shifts[0]; state.currentUserId = 'u2'; state.activeTab = 'home'; state.rosterDate = nextShift?.date || todayISO(); state.rosterWeekAnchor = state.rosterDate; }
  if (preview === 'menu-employee' && !currentUser()) { state.currentUserId = 'u2'; state.activeTab = 'home'; state.showMoreMenu = true; }
  if (preview === 'chat-employee' && !currentUser()) { state.currentUserId = 'u2'; state.activeTab = 'inbox'; state.selectedThreadId = 'dm-u1-u2'; state.mobileThreadOpen = true; }
  if (preview === 'chat-admin' && !currentUser()) { state.currentUserId = 'u1'; state.activeTab = 'inbox'; state.selectedThreadId = 'team-all'; }
  if (preview === 'chat-starter-admin' && !currentUser()) { state.currentUserId = 'u1'; state.activeTab = 'inbox'; state.selectedThreadId = 'team-all'; state.showChatStarter = true; }
  if (preview === 'chat-starter-employee' && !currentUser()) { state.currentUserId = 'u2'; state.activeTab = 'inbox'; state.selectedThreadId = 'dm-u1-u2'; state.showChatStarter = true; }
  if (preview === 'attach-employee' && !currentUser()) { state.currentUserId = 'u2'; state.activeTab = 'inbox'; state.selectedThreadId = 'dm-u1-u2'; state.mobileThreadOpen = true; state.showAttachmentSheet = true; state.composerAttachments = [{name:'Roster-photo.jpg'}]; }
  if (preview === 'clock-employee' && !currentUser()) { state.currentUserId = 'u2'; state.activeTab = 'clock'; state.rosterDate = todayISO(); }
  if (preview === 'clock-employee-shift' && !currentUser()) { const nextShift = state.shifts.find(s => s.employeeIds.includes('u2')) || state.shifts[0]; state.currentUserId = 'u2'; state.activeTab = 'clock'; state.rosterDate = nextShift?.date || todayISO(); state.rosterWeekAnchor = state.rosterDate; }
  saveState();
  render();
})();
if (state.currentUserId) { try { history.replaceState({}, document.title, location.pathname); } catch (e) {} }


/* v140 app-like interaction hardening */
(function appLikeInteractionHardening() {
  if (window.__earthRosterInteractionHardening) return;
  window.__earthRosterInteractionHardening = true;
  let lastTouchEnd = 0;
  const passiveFalse = { passive: false };
  const preventIfCancelable = (event) => {
    if (event && event.cancelable) event.preventDefault();
  };

  document.documentElement.style.overscrollBehaviorX = 'none';
  document.documentElement.style.overflowX = 'hidden';
  document.body.style.overscrollBehaviorX = 'none';
  document.body.style.overflowX = 'hidden';
  document.body.style.touchAction = 'pan-y';

  ['gesturestart', 'gesturechange', 'gestureend'].forEach((eventName) => {
    document.addEventListener(eventName, preventIfCancelable, passiveFalse);
  });

  document.addEventListener('touchstart', function (event) {
    if ((event.touches && event.touches.length > 1) || (typeof event.scale === 'number' && event.scale !== 1)) {
      preventIfCancelable(event);
    }
  }, passiveFalse);

  document.addEventListener('touchmove', function (event) {
    if ((event.touches && event.touches.length > 1) || (typeof event.scale === 'number' && event.scale !== 1)) {
      preventIfCancelable(event);
    }
  }, passiveFalse);

  document.addEventListener('touchend', function (event) {
    const now = Date.now();
    if (now - lastTouchEnd <= 320) {
      preventIfCancelable(event);
    }
    lastTouchEnd = now;
  }, passiveFalse);

  document.addEventListener('dblclick', preventIfCancelable, passiveFalse);

  window.addEventListener('wheel', function (event) {
    if (event.ctrlKey) preventIfCancelable(event);
  }, passiveFalse);

  window.addEventListener('keydown', function (event) {
    const key = event.key;
    if ((event.ctrlKey || event.metaKey) && ['+', '=', '-', '_', '0'].includes(key)) {
      preventIfCancelable(event);
    }
  }, passiveFalse);

  window.addEventListener('resize', function () {
    document.documentElement.style.overflowX = 'hidden';
    document.body.style.overflowX = 'hidden';
  });
})();
