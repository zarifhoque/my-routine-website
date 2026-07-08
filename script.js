const ROUTINE = {
  1: [ ['13:30','14:50','CSE241'], ['15:00','16:20','CSE381'], ['16:30','17:50','CSE241'] ],
  2: [ ['16:30','18:30','CSE242 Lab'] ],
  3: [ ['13:30','14:50','CSE241'], ['15:00','16:20','CSE381'], ['16:30','17:50','CSE241'] ],
  4: [ ['13:30','15:30','CSE382 Lab'], ['16:30','18:30','CSE242 Lab'] ],
  5: [], 6: [], 0: [],
};
const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const DAY_SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const DAY_ORDER = [1,2,3,4,5,6,0];

const toMin = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
const fmt = mins => {
  let h = Math.floor(mins/60), m = mins%60;
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2,'0')} ${ap}`;
};

const nav = document.getElementById('dayNav');
const scheduleEl = document.getElementById('schedule');
const nextCard = document.getElementById('nextCard');

let selectedDay = Number(localStorage.getItem('selectedDay'));
if (isNaN(selectedDay)) selectedDay = new Date().getDay();

function buildNav(){
  nav.innerHTML = '';
  DAY_ORDER.forEach(d => {
    const btn = document.createElement('button');
    btn.textContent = DAY_SHORT[d];
    if (d === new Date().getDay()) {
      const dot = document.createElement('span');
      dot.className = 'dot';
      btn.appendChild(dot);
    }
    if (d === selectedDay) btn.classList.add('active');
    btn.onclick = () => { selectedDay = d; localStorage.setItem('selectedDay', d); render(); };
    nav.appendChild(btn);
  });
}

function findNextClass(){
  const now = new Date();
  const nowMin = now.getHours()*60 + now.getMinutes();
  for (let i = 0; i < 8; i++){
    const d = (now.getDay() + i) % 7;
    const items = ROUTINE[d] || [];
    for (const [s,e,course] of items){
      const startMin = toMin(s);
      if (i === 0 && toMin(e) <= nowMin) continue;
      if (i === 0 && startMin <= nowMin && toMin(e) > nowMin){
        return { course, s, e, day: d, live: true, offset: i };
      }
      if (i > 0 || startMin > nowMin){
        return { course, s, e, day: d, live: false, offset: i };
      }
    }
  }
  return null;
}

function renderNextCard(){
  const n = findNextClass();
  if (!n){ nextCard.innerHTML = `<div class="label">Up next</div><div class="title">Nothing scheduled 🎉</div>`; return; }
  if (n.live){
    const now = new Date();
    const nowMin = now.getHours()*60 + now.getMinutes();
    const pct = Math.min(100, Math.max(0, ((nowMin - toMin(n.s)) / (toMin(n.e) - toMin(n.s))) * 100));
    nextCard.innerHTML = `
      <div class="label">Happening now</div>
      <div class="title">${n.course}</div>
      <div class="meta">until ${fmt(toMin(n.e))}</div>
      <div class="progress"><div style="width:${pct}%"></div></div>`;
  } else {
    const dayLabel = n.offset === 0 ? 'today' : n.offset === 1 ? 'tomorrow' : DAY_NAMES[n.day];
    nextCard.innerHTML = `
      <div class="label">Up next</div>
      <div class="title">${n.course}</div>
      <div class="meta">${dayLabel} · ${fmt(toMin(n.s))} – ${fmt(toMin(n.e))}</div>`;
  }
}

function renderSchedule(){
  const items = ROUTINE[selectedDay] || [];
  const isToday = selectedDay === new Date().getDay();
  const now = new Date();
  const nowMin = now.getHours()*60 + now.getMinutes();

  if (!items.length){
    scheduleEl.innerHTML = `<div class="empty"><div class="big">☕</div>No classes on ${DAY_NAMES[selectedDay]}</div>`;
    return;
  }

  scheduleEl.innerHTML = items.map(([s,e,course]) => {
    const startMin = toMin(s), endMin = toMin(e);
    const live = isToday && nowMin >= startMin && nowMin < endMin;
    const done = isToday && nowMin >= endMin;
    const pct = live ? Math.min(100, ((nowMin - startMin) / (endMin - startMin)) * 100) : 0;
    return `
      <div class="classCard ${live ? 'now' : ''}" style="${done ? 'opacity:.55' : ''}">
        <div class="top">
          <div>
            <div class="course">${course}</div>
            <div class="time">${fmt(startMin)} – ${fmt(endMin)}</div>
          </div>
          ${live ? '<span class="badge">NOW</span>' : ''}
        </div>
        ${live ? `<div class="progress"><div style="width:${pct}%"></div></div>` : ''}
      </div>`;
  }).join('');
}

function render(){
  buildNav();
  renderNextCard();
  renderSchedule();
}

// theme toggle
const themeBtn = document.getElementById('themeBtn');
function applyTheme(t){
  document.documentElement.setAttribute('data-theme', t);
  themeBtn.textContent = t === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('theme', t);
}
applyTheme(localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
themeBtn.onclick = () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');

// offline indicator
function updateOnlineState(){ document.body.classList.toggle('offline', !navigator.onLine); }
window.addEventListener('online', updateOnlineState);
window.addEventListener('offline', updateOnlineState);
updateOnlineState();

render();
setInterval(render, 30000);

if ('serviceWorker' in navigator){
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
