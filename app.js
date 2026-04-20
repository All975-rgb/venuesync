/* ═══════════════════════════════════════════════════════
   VenueSync — Application Core (Enhanced)
   ═══════════════════════════════════════════════════════ */

// ─── ZONE DATA MODEL ───
const ZONES = [
  { id: 'north-gate', name: 'North Gate', crowd: 6820, capacity: 8000, temp: 28.4, lidar: 98.2 },
  { id: 'south-gate', name: 'South Gate', crowd: 5240, capacity: 7500, temp: 26.1, lidar: 99.1 },
  { id: 'east-concourse', name: 'East Concourse', crowd: 7450, capacity: 8500, temp: 31.2, lidar: 97.8 },
  { id: 'west-concourse', name: 'West Concourse', crowd: 8100, capacity: 8500, temp: 33.7, lidar: 82.4 },
  { id: 'section-100', name: 'Section 100-120', crowd: 5600, capacity: 9000, temp: 24.8, lidar: 99.5 },
  { id: 'section-200', name: 'Section 200-220', crowd: 4200, capacity: 9000, temp: 23.5, lidar: 98.7 },
  { id: 'vip-lounge', name: 'VIP Lounge', crowd: 1280, capacity: 2000, temp: 22.0, lidar: 99.8 },
  { id: 'parking-b', name: 'Parking Level B', crowd: 3628, capacity: 5000, temp: 20.5, lidar: 0 },
];

const ZONE_COLORS = ['#268bd2', '#2aa198', '#d33682', '#b58900', '#859900', '#6c71c4', '#cb4b16', '#586e75'];

const STAFF_TYPES = [
  { key: 'security', label: 'Security', icon: '🛡️', color: '#268bd2' },
  { key: 'medical', label: 'Medical', icon: '🏥', color: '#d33682' },
  { key: 'crowd', label: 'Crowd Ctrl', icon: '👥', color: '#2aa198' },
  { key: 'maintenance', label: 'Maintenance', icon: '🔧', color: '#b58900' },
  { key: 'cleaning', label: 'Cleaning', icon: '🧹', color: '#859900' },
];

// Zone staff allocation
const zoneStaff = {};
ZONES.forEach(z => {
  zoneStaff[z.id] = {
    security: randInt(3, 10), medical: randInt(1, 5), crowd: randInt(2, 8),
    maintenance: randInt(1, 4), cleaning: randInt(1, 3)
  };
});

let crowdFlowData = [];
let currentAnalyticsZone = 'all';
let currentDataset = 'crowd';

// ─── PRELOADER ───
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('preloader').classList.add('fade-out');
    document.getElementById('app').classList.remove('hidden');
    initApp();
  }, 1800);
});

function initApp() {
  initClock();
  initNavigation();
  initSidebarToggle();
  initDashboard();
  initVenueMap();
  initAnalytics();
  initDispatch();
  initEdgeNodes();
  initHeaderDropdowns();
  initAuditLogs();
  initProtocols();
  startLiveUpdates();
}

// ─── UTILITY ───
function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max)); }
function generateTimeSeries(count, base, variance) {
  const data = []; let val = base;
  for (let i = 0; i < count; i++) {
    val += rand(-variance, variance);
    val = Math.max(base * 0.5, Math.min(base * 1.5, val));
    data.push(val);
  }
  return data;
}

// ─── CLOCK ───
function initClock() {
  const el = document.getElementById('live-clock');
  const tick = () => { el.textContent = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
  tick(); setInterval(tick, 1000);
}

// ─── NAVIGATION ───
function initNavigation() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      const target = document.getElementById('page-' + btn.dataset.page);
      if (target) target.classList.add('active');
      document.getElementById('page-title').textContent = btn.querySelector('span').textContent;
    });
  });
}
function initSidebarToggle() { document.getElementById('sidebar-toggle').addEventListener('click', () => { document.getElementById('app').classList.toggle('sidebar-collapsed'); }); }

function initHeaderDropdowns() {
  const alertsBtn = document.getElementById('alerts-btn');
  const alertsDropdown = document.getElementById('alerts-dropdown');
  const avatarBtn = document.getElementById('avatar-btn');
  const profileDropdown = document.getElementById('profile-dropdown');

  if(alertsBtn) {
    alertsBtn.onclick = (e) => { e.stopPropagation(); alertsDropdown.classList.toggle('show'); if(profileDropdown) profileDropdown.classList.remove('show'); };
  }
  if(avatarBtn) {
    avatarBtn.onclick = (e) => { e.stopPropagation(); profileDropdown.classList.toggle('show'); if(alertsDropdown) alertsDropdown.classList.remove('show'); };
  }
  document.addEventListener('click', (e) => {
    if(alertsDropdown && !alertsBtn.contains(e.target) && !alertsDropdown.contains(e.target)) alertsDropdown.classList.remove('show');
    if(profileDropdown && !avatarBtn.contains(e.target) && !profileDropdown.contains(e.target)) profileDropdown.classList.remove('show');
  });
}

// ─── CANVAS HELPERS ───
function drawLine(ctx, points, color, width = 2, fill = false) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const xc = (points[i][0] + points[i - 1][0]) / 2;
    const yc = (points[i][1] + points[i - 1][1]) / 2;
    ctx.quadraticCurveTo(points[i - 1][0], points[i - 1][1], xc, yc);
  }
  ctx.lineTo(points[points.length - 1][0], points[points.length - 1][1]);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  if (fill) {
    const last = points[points.length - 1], first = points[0];
    ctx.lineTo(last[0], ctx.canvas.height); ctx.lineTo(first[0], ctx.canvas.height);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
}

// ═══════════════════ DASHBOARD ═══════════════════
function initDashboard() {
  const baseTotal = ZONES.reduce((sum, z) => sum + z.crowd, 0);
  crowdFlowData = Array(60).fill(0).map(() => baseTotal + randInt(-80, 80));
  renderCrowdFlowChart();
  renderAmenities();
  renderPCAChart();
  renderAlerts();
  renderStaffDonut();
  renderMinimap();
  renderSmartSuggestions();
}

function renderCrowdFlowChart() {
  const canvas = document.getElementById('chart-crowd-flow');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.parentElement.clientWidth - 40, h = 200;
  canvas.width = w; canvas.height = h;
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) { const y = (h / 5) * i + 10; ctx.strokeStyle = 'rgba(148,163,184,0.06)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  
  const maxVal = Math.max(...crowdFlowData);
  const minVal = Math.min(...crowdFlowData);
  const range = maxVal - minVal || 1;
  const pts = crowdFlowData.map((v, i) => [(i / (crowdFlowData.length - 1)) * w, h - ((v - minVal) / range) * h]);
  
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(38,139,210,0.2)'); grad.addColorStop(1, 'rgba(38,139,210,0)');
  drawLine(ctx, pts, '#268bd2', 2.5, grad);
  const last = pts[pts.length - 1];
  ctx.beginPath(); ctx.arc(last[0], last[1], 4, 0, Math.PI * 2); ctx.fillStyle = '#268bd2'; ctx.fill();
  ctx.beginPath(); ctx.arc(last[0], last[1], 8, 0, Math.PI * 2); ctx.fillStyle = 'rgba(38,139,210,0.3)'; ctx.fill();
}

function renderAmenities() {
  // Amenities scale dynamically with total crowd
  const totalCrowd = ZONES.filter(z => z.id !== 'parking-b').reduce((s, z) => s + z.crowd, 0);
  const crowdFactor = Math.max(0, totalCrowd / 40000); // 0..1 scale
  const amenities = [
    { name: 'Food Court A', icon: '🍔', baseQueue: 84, baseWait: 6.2, color: '#ef4444' },
    { name: 'Beer Garden', icon: '🍺', baseQueue: 62, baseWait: 4.8, color: '#fbbf24' },
    { name: 'Restrooms North', icon: '🚻', baseQueue: 45, baseWait: 3.1, color: '#22d3ee' },
    { name: 'Merchandise', icon: '🏪', baseQueue: 28, baseWait: 2.4, color: '#34d399' },
    { name: 'VIP Lounge Bar', icon: '🥂', baseQueue: 12, baseWait: 1.1, color: '#34d399' },
  ];
  document.getElementById('amenity-list').innerHTML = amenities.map(a => {
    const queue = Math.round(a.baseQueue * crowdFactor + rand(-3, 3));
    const wait = Math.max(0, (a.baseWait * crowdFactor + rand(-0.2, 0.2))).toFixed(1);
    const pct = Math.min(100, (wait / 8) * 100);
    const color = wait > 5 ? '#ef4444' : wait > 3 ? '#fbbf24' : '#34d399';
    return `<div class="amenity-item"><div class="amenity-icon">${a.icon}</div><div class="amenity-info"><div class="amenity-name">${a.name}</div><div class="amenity-queue">${Math.max(0, queue)} in queue</div></div><div class="amenity-bar"><div class="amenity-bar-fill" style="width:${pct}%;background:${color}"></div></div><div class="amenity-wait" style="color:${color}">${wait}m</div></div>`;
  }).join('');
}

function renderPCAChart() {
  const canvas = document.getElementById('chart-pca');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.parentElement.clientWidth - 40, h = 180;
  canvas.width = w; canvas.height = h; ctx.clearRect(0, 0, w, h);
  const clusters = [{ cx: w * 0.3, cy: h * 0.4, color: 'rgba(99,102,241,0.6)', r: 60 }, { cx: w * 0.65, cy: h * 0.55, color: 'rgba(34,211,238,0.6)', r: 50 }, { cx: w * 0.5, cy: h * 0.7, color: 'rgba(244,114,182,0.5)', r: 40 }];
  clusters.forEach(cl => { for (let i = 0; i < 35; i++) { const angle = rand(0, Math.PI * 2), dist = rand(0, cl.r); ctx.beginPath(); ctx.arc(cl.cx + Math.cos(angle) * dist, cl.cy + Math.sin(angle) * dist * 0.6, rand(2, 4), 0, Math.PI * 2); ctx.fillStyle = cl.color; ctx.fill(); } });
  ctx.strokeStyle = 'rgba(148,163,184,0.15)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(30, h - 10); ctx.lineTo(w - 10, h - 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, 10); ctx.lineTo(30, h - 10); ctx.stroke();
  ctx.fillStyle = 'rgba(148,163,184,0.4)'; ctx.font = '10px Inter';
  ctx.fillText('PC1', w / 2, h - 1); ctx.save(); ctx.translate(10, h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('PC2', 0, 0); ctx.restore();
  
  updateSurgePrediction();
}

function updateSurgePrediction() {
  const meta = document.getElementById('prediction-meta');
  if(!meta) return;

  const activeZones = ZONES.filter(z => z.id !== 'parking-b');
  const targetZone = activeZones.reduce((max, z) => (z.crowd / z.capacity > max.crowd / max.capacity ? z : max), activeZones[0]);
  
  const confidence = randInt(82, 98);
  const nextSurge = randInt(2, 12);
  const hotspot = targetZone ? targetZone.name : 'Unknown';

  meta.innerHTML = `<div class="pred-item"><span class="pred-value" style="color:#818cf8">${confidence}%</span><span class="pred-label">Confidence</span></div><div class="pred-item"><span class="pred-value" style="color:#22d3ee">+${nextSurge}min</span><span class="pred-label">Surge ETA</span></div><div class="pred-item"><span class="pred-value" style="color:#f472b6;font-size:0.8rem;font-weight:700;white-space:nowrap;max-width:90px;overflow:hidden;text-overflow:ellipsis;" title="${hotspot}">${hotspot}</span><span class="pred-label">Target Zone</span></div>`;
}

let activeAlertsList = [
  { type: 'critical', icon: '🚨', title: 'Emergency Protocol Initiated', desc: 'Evacuation routing enabled. All sector gates switched to outflow.', time: 'Just now' },
  { type: 'critical', icon: '❌', title: 'System Failure', desc: 'Edge Node TE960M-008 (Parking Level B) offline. Telemetry stream lost.', time: '2m ago' },
  { type: 'warning', icon: '⏱️', title: 'Time for Exit', desc: 'Exit sequence scheduled for 45 minutes from now. Prepare concourses.', time: '8m ago' },
  { type: 'info', icon: '🟢', title: 'System Active', desc: 'All telemetry pipelines active.', time: '14m ago' }
];

function renderAlerts() {
  const feed = document.getElementById('alert-feed');
  if(!feed) return;
  feed.innerHTML = activeAlertsList.map(a => `<li class="alert-item alert-item--${a.type}"><span class="alert-icon">${a.icon}</span><div class="alert-body"><div class="alert-title">${a.title}</div><div class="alert-desc">${a.desc}</div></div><span class="alert-time">${a.time}</span></li>`).join('');
  
  const badge = document.getElementById('alert-count-badge');
  if(badge) badge.textContent = activeAlertsList.length;
}

function pollRealTimeAlerts() {
  const activeZones = ZONES.filter(z => z.id !== 'parking-b');
  const hotspot = activeZones.reduce((max, z) => (z.crowd / z.capacity > max.crowd / max.capacity ? z : max), activeZones[0]);
  
  let newAlert = null;
  const dFormat = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute:'2-digit' });
  const chance = Math.random();

  if (window.ACTIVE_PROTOCOL && window.ACTIVE_PROTOCOL.includes('Emergency') && chance < 0.3) {
      newAlert = { type: 'critical', icon: '🚨', title: 'Emergency Protocol Active', desc: 'Directing all crowd vectors to nearest outer gates.', time: dFormat };
  } else if (chance < 0.08) {
      newAlert = { type: 'critical', icon: '❌', title: 'System Failure', desc: 'Node TE960M-008 dropped packets. Heartbeat lost.', time: dFormat };
  } else if (chance < 0.16) {
      newAlert = { type: 'warning', icon: '⏱️', title: 'Schedule Alert', desc: 'It is time for exit. Pre-staging queue barriers.', time: dFormat };
  } else if (hotspot && hotspot.crowd / hotspot.capacity > 0.8) {
     newAlert = { type: 'warning', icon: '⚠️', title: `Density Alert: ${hotspot.name}`, desc: `Zone operating at ${(hotspot.crowd/hotspot.capacity*100).toFixed(0)}% capacity. Routing intelligence suggests intervention.`, time: dFormat };
  } else {
     const msgs = ['All sector boundaries operating nominally.', 'Staff rotations verified for North sector.', 'Thermal checks clear across entry gates.', 'No latency detected on edge nodes.'];
     newAlert = { type: 'info', icon: '🟢', title: 'System Nominal', desc: msgs[randInt(0, msgs.length)], time: dFormat };
  }
  
  activeAlertsList.unshift(newAlert);
  if(activeAlertsList.length > 5) activeAlertsList.pop();
  
  renderAlerts();
}

function renderStaffDonut() {
  const canvas = document.getElementById('chart-staff-donut');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = 180; canvas.height = 180;
  const cx = 90, cy = 90, r = 70, lineW = 14;
  const totals = {}; STAFF_TYPES.forEach(t => { totals[t.key] = 0; Object.values(zoneStaff).forEach(zs => { totals[t.key] += zs[t.key]; }); });
  const segments = STAFF_TYPES.map(t => ({ label: t.label, value: totals[t.key], color: t.color }));
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  document.getElementById('staff-total').textContent = total;
  let startAngle = -Math.PI / 2;
  segments.forEach(seg => { const sweep = (seg.value / total) * Math.PI * 2; ctx.beginPath(); ctx.arc(cx, cy, r, startAngle, startAngle + sweep); ctx.strokeStyle = seg.color; ctx.lineWidth = lineW; ctx.lineCap = 'round'; ctx.stroke(); startAngle += sweep + 0.04; });
  document.getElementById('staff-legend').innerHTML = segments.map(s => `<div class="staff-legend-item"><span class="staff-legend-dot" style="background:${s.color}"></span>${s.label} (${s.value})</div>`).join('');
}

// ─── SMART SUGGESTIONS (AI-powered) ───
function renderSmartSuggestions() {
  const sorted = [...ZONES].filter(z => z.id !== 'parking-b').sort((a, b) => (b.crowd / b.capacity) - (a.crowd / a.capacity));
  const proto = window.ACTIVE_PROTOCOL || '✅ Normal Entry';
  const protoTitle = proto.replace(/[^a-zA-Z ]/g, '').trim();

  const suggestions = sorted.slice(0, 4).map(z => {
    const density = z.crowd / z.capacity;
    const level = density > 0.85 ? 'high' : density > 0.6 ? 'medium' : 'low';
    const badgeClass = level === 'high' ? '' : level;
    const staffNeeds = getStaffRecommendation(z, density, protoTitle);
    
    let actionTxt = 'Monitor continuously';
    if(protoTitle.includes('Emergency')) actionTxt = 'EVACUATE DIRECTLY';
    else if(protoTitle.includes('Exit')) actionTxt = 'Reverse route flows';

    return `<div class="suggestion-item">
      <span class="suggestion-zone-badge ${badgeClass}">${z.name}</span>
      <div class="suggestion-body">
        <div class="suggestion-title">[${protoTitle}] — ${actionTxt}</div>
        <div class="suggestion-detail">${z.crowd.toLocaleString()} occupants | Movement pace: ${randInt(1,5)}m/s</div>
        <div class="suggestion-staff-row">${staffNeeds.map(s => `<span class="suggestion-staff-chip" style="font-weight:700;color:var(--text-primary);background:rgba(99,102,241,0.2);">${s.icon} Deploy +${s.count} ${s.label}</span>`).join('')}</div>
      </div>
      <span class="suggestion-crowd ${density < 0.85 ? 'med' : ''}">${z.crowd.toLocaleString()}</span>
    </div>`;
  });
  const cont = document.getElementById('suggestions-content');
  if(cont) cont.innerHTML = suggestions.join('');
}

function getStaffRecommendation(zone, density, proto) {
  const recs = [];
  let mult = 1;
  if(proto.includes('Emergency')) mult = 3;
  if(proto.includes('Exit')) mult = 1.5;

  if (density > 0.85) {
    recs.push({ icon: '👥', label: 'Crowd Ctrl', count: Math.ceil(density * 8 * mult) });
    recs.push({ icon: '🛡️', label: 'Security', count: Math.ceil(density * 5 * mult) });
  } else if (density > 0.6) {
    recs.push({ icon: '👥', label: 'Crowd Ctrl', count: Math.ceil(density * 4 * mult) });
    recs.push({ icon: '🛡️', label: 'Security', count: Math.ceil(density * 2 * mult) });
  } else {
    recs.push({ icon: '🛡️', label: 'Security', count: Math.ceil(1 * mult) });
  }
  return recs;
}


// ─── VENUE MINIMAP ───
let mapRotationAngle = 0;
function renderMinimap() {
  const canvas = document.getElementById('venue-minimap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const parent = canvas.parentElement;
  const w = parent.clientWidth - 20;
  const h = Math.min(parent.clientHeight || 300, 340);
  canvas.width = w; canvas.height = h;
  mapRotationAngle += 0.01;
  drawVenueLayout(ctx, w, h, mapRotationAngle);
}

function drawVenueLayout(ctx, w, h, rotation) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2 + 10, rx = Math.min(w, h) * 0.42, ry = rx * 0.5;
  
  // Outer stadium bound
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); 
  ctx.fillStyle = 'rgba(15,23,42,0.6)'; ctx.fill();
  ctx.strokeStyle = 'rgba(99,102,241,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  
  // Inner pitch
  ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.4, ry * 0.4, 0, 0, Math.PI * 2); 
  ctx.strokeStyle = 'rgba(52,211,153,0.4)'; ctx.lineWidth = 1.5; ctx.stroke(); 
  ctx.fillStyle = 'rgba(52,211,153,0.05)'; ctx.fill();
  
  const zonesToDraw = ZONES.filter(z => z.id !== 'parking-b');
  const total = zonesToDraw.length;
  
  for (let i = 0; i < total; i++) {
    const z = zonesToDraw[i];
    const angleStart = rotation + (i / total) * Math.PI * 2;
    const angleEnd = rotation + ((i + 1) / total) * Math.PI * 2;
    const midAngle = (angleStart + angleEnd) / 2;
    
    // Draw polygon for section
    ctx.beginPath(); 
    ctx.moveTo(cx + Math.cos(angleStart) * rx * 0.42, cy + Math.sin(angleStart) * ry * 0.42);
    ctx.lineTo(cx + Math.cos(angleStart) * rx * 0.95, cy + Math.sin(angleStart) * ry * 0.95);
    ctx.arc(cx, cy, rx * 0.95, angleStart, angleEnd, false);
    ctx.lineTo(cx + Math.cos(angleEnd) * rx * 0.42, cy + Math.sin(angleEnd) * ry * 0.42);
    ctx.arc(cx, cy, rx * 0.42, angleEnd, angleStart, true);
    ctx.closePath();
    
    const density = z.crowd / z.capacity;
    const r = density < 0.6 ? '52,211,153' : density < 0.85 ? '251,191,36' : '239,68,68';
    ctx.fillStyle = `rgba(${r},${density * 0.35 + 0.1})`; ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.15)'; ctx.lineWidth = 1; ctx.stroke();
    
    // Calculate label positioning
    const lx = cx + Math.cos(midAngle) * rx * 0.68;
    const ly = cy + Math.sin(midAngle) * ry * 0.68;
    
    // Read real staff count from the shared zoneStaff state
    const realStaff = zoneStaff[z.id] ? Object.values(zoneStaff[z.id]).reduce((a,b) => a+b, 0) : 0;

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Inter';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${z.name}`, lx, ly - 8);
    ctx.fillStyle = `rgb(${r})`;
    ctx.fillText(`👥 Crowd ${z.crowd.toLocaleString()}`, lx, ly + 6);
    ctx.fillStyle = `#818cf8`;
    ctx.fillText(`🛡️ Staff: ${realStaff}`, lx, ly + 18);
  }
}

// ═══════════════════ VENUE MAP PAGE ═══════════════════
let venueMapLayer = 'density';
let venueMapZoom = 1.0;
let venueMapRotation = 0;
let venueMapDragging = false;
let venueMapLastX = 0;

function initVenueMap() {
  const canvas = document.getElementById('venue-fullmap');

  document.getElementById('nav-venue-map').addEventListener('click', () => {
    setTimeout(renderFullVenueMap, 50);
  });

  // Layer buttons
  document.querySelectorAll('[data-layer]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-layer]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      venueMapLayer = btn.dataset.layer;
      renderFullVenueMap();
    });
  });

  // Zoom controls (buttons)
  document.getElementById('map-zoom-in')?.addEventListener('click', () => { venueMapZoom = Math.min(2.5, venueMapZoom + 0.15); renderFullVenueMap(); });
  document.getElementById('map-zoom-out')?.addEventListener('click', () => { venueMapZoom = Math.max(0.4, venueMapZoom - 0.15); renderFullVenueMap(); });
  document.getElementById('map-reset')?.addEventListener('click', () => { venueMapZoom = 1.0; venueMapRotation = 0; renderFullVenueMap(); });

  // Mouse wheel zoom
  if (canvas) {
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      venueMapZoom = Math.max(0.4, Math.min(2.5, venueMapZoom + delta));
      renderFullVenueMap();
    }, { passive: false });

    // Mouse drag to rotate
    canvas.addEventListener('mousedown', (e) => {
      venueMapDragging = true;
      venueMapLastX = e.clientX;
      canvas.style.cursor = 'grabbing';
    });
    canvas.addEventListener('mousemove', (e) => {
      if (!venueMapDragging) return;
      const dx = e.clientX - venueMapLastX;
      venueMapRotation += dx * 0.005;
      venueMapLastX = e.clientX;
      renderFullVenueMap();
    });
    canvas.addEventListener('mouseup', () => { venueMapDragging = false; canvas.style.cursor = 'grab'; });
    canvas.addEventListener('mouseleave', () => { venueMapDragging = false; canvas.style.cursor = 'grab'; });
    canvas.style.cursor = 'grab';

    // Touch support for mobile
    canvas.addEventListener('touchstart', (e) => {
      venueMapDragging = true;
      venueMapLastX = e.touches[0].clientX;
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      if (!venueMapDragging) return;
      const dx = e.touches[0].clientX - venueMapLastX;
      venueMapRotation += dx * 0.005;
      venueMapLastX = e.touches[0].clientX;
      renderFullVenueMap();
    }, { passive: true });
    canvas.addEventListener('touchend', () => { venueMapDragging = false; });
  }
}

function renderFullVenueMap() {
  const canvas = document.getElementById('venue-fullmap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const parent = canvas.parentElement;
  const w = parent.clientWidth; 
  const h = Math.max(600, parent.clientHeight || 650);
  canvas.width = w; canvas.height = h;
  ctx.clearRect(0, 0, w, h);

  const cx = w / 2, cy = h / 2;
  const baseR = Math.min(w, h) * 0.35 * venueMapZoom;
  const ry = baseR * 0.55;

  // Background grid
  ctx.globalAlpha = 0.08;
  for (let gx = 0; gx < w; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.strokeStyle = '#586e75'; ctx.lineWidth = 0.5; ctx.stroke(); }
  for (let gy = 0; gy < h; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.strokeStyle = '#586e75'; ctx.lineWidth = 0.5; ctx.stroke(); }
  ctx.globalAlpha = 1.0;

  // Outer stadium ring (glow)
  ctx.shadowColor = 'rgba(38,139,210,0.3)';
  ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.ellipse(cx, cy, baseR + 20, ry + 12, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(38,139,210,0.15)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.shadowBlur = 0;

  // Outer stadium wall
  ctx.beginPath(); ctx.ellipse(cx, cy, baseR, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,43,54,0.5)'; ctx.fill();
  ctx.strokeStyle = 'rgba(38,139,210,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();

  // Inner pitch
  ctx.beginPath(); ctx.ellipse(cx, cy, baseR * 0.32, ry * 0.32, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(52,211,153,0.08)'; ctx.fill();
  ctx.strokeStyle = 'rgba(52,211,153,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  // Pitch label
  ctx.fillStyle = 'rgba(52,211,153,0.5)'; ctx.font = `${12 * venueMapZoom}px Inter`; ctx.textAlign = 'center';
  ctx.fillText('PITCH', cx, cy + 4);

  // Draw zone sectors
  const activeZones = ZONES.filter(z => z.id !== 'parking-b');
  const total = activeZones.length;

  activeZones.forEach((z, i) => {
    const angleStart = (i / total) * Math.PI * 2 - Math.PI / 2 + venueMapRotation;
    const angleEnd = ((i + 1) / total) * Math.PI * 2 - Math.PI / 2 + venueMapRotation;
    const midAngle = (angleStart + angleEnd) / 2;
    const density = z.crowd / z.capacity;

    // Sector wedge
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angleStart) * baseR * 0.35, cy + Math.sin(angleStart) * ry * 0.35);
    ctx.lineTo(cx + Math.cos(angleStart) * baseR * 0.95, cy + Math.sin(angleStart) * ry * 0.95);
    ctx.arc(cx, cy, baseR * 0.95, angleStart, angleEnd, false);
    ctx.lineTo(cx + Math.cos(angleEnd) * baseR * 0.35, cy + Math.sin(angleEnd) * ry * 0.35);
    ctx.arc(cx, cy, baseR * 0.35, angleEnd, angleStart, true);
    ctx.closePath();

    // Color by active layer
    if (venueMapLayer === 'density') {
      const r = density < 0.6 ? '52,211,153' : density < 0.85 ? '251,191,36' : '239,68,68';
      ctx.fillStyle = `rgba(${r},${density * 0.4 + 0.1})`;
    } else if (venueMapLayer === 'flow') {
      const speed = density * 5;
      const hue = Math.max(0, 120 - speed * 30);
      ctx.fillStyle = `hsla(${hue}, 70%, 40%, ${0.15 + density * 0.3})`;
    } else {
      // Sensors: LiDAR quality
      const quality = z.lidar / 100;
      ctx.fillStyle = `rgba(38,139,210,${quality * 0.35 + 0.05})`;
    }
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.2)'; ctx.lineWidth = 1; ctx.stroke();

    // Zone labels
    const lx = cx + Math.cos(midAngle) * baseR * 0.65;
    const ly = cy + Math.sin(midAngle) * ry * 0.65;
    const fontSize = Math.max(10, 13 * venueMapZoom);

    ctx.fillStyle = '#000'; ctx.font = `bold ${fontSize}px Inter`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(z.name, lx, ly - fontSize);

    if (venueMapLayer === 'density') {
      const r = density < 0.6 ? '52,211,153' : density < 0.85 ? '180,130,0' : '200,50,50';
      ctx.fillStyle = `rgb(${r})`;
      ctx.font = `${fontSize - 1}px Inter`;
      ctx.fillText(`${z.crowd.toLocaleString()} / ${z.capacity.toLocaleString()}`, lx, ly + 2);
      ctx.fillStyle = '#586e75'; ctx.font = `${fontSize - 2}px Inter`;
      ctx.fillText(`${(density * 100).toFixed(0)}% occupied`, lx, ly + fontSize + 2);
    } else if (venueMapLayer === 'flow') {
      ctx.fillStyle = '#586e75'; ctx.font = `${fontSize - 1}px Inter`;
      ctx.fillText(`${z.temp.toFixed(1)}°C · ${(density * 4.5).toFixed(1)} m/s`, lx, ly + 2);
    } else {
      ctx.fillStyle = z.lidar > 90 ? '#2aa198' : z.lidar > 70 ? '#b58900' : '#dc322f';
      ctx.font = `${fontSize - 1}px Inter`;
      ctx.fillText(`LiDAR: ${z.lidar.toFixed(1)}%`, lx, ly + 2);
      ctx.fillStyle = '#586e75'; ctx.font = `${fontSize - 2}px Inter`;
      ctx.fillText(`Temp: ${z.temp.toFixed(1)}°C`, lx, ly + fontSize + 2);
    }

    // Flow arrows (only on flow layer)
    if (venueMapLayer === 'flow' && density > 0.3) {
      const arrowDist = baseR * 0.82;
      const ax = cx + Math.cos(midAngle) * arrowDist;
      const ay = cy + Math.sin(midAngle) * ry / baseR * arrowDist;
      const arrowLen = 14 * venueMapZoom;
      const outAngle = midAngle;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + Math.cos(outAngle) * arrowLen, ay + Math.sin(outAngle) * arrowLen * 0.55);
      ctx.strokeStyle = `rgba(251,191,36,${0.4 + density * 0.5})`; ctx.lineWidth = 2.5; ctx.stroke();
      // Arrowhead
      const tipX = ax + Math.cos(outAngle) * arrowLen, tipY = ay + Math.sin(outAngle) * arrowLen * 0.55;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - Math.cos(outAngle - 0.4) * 8, tipY - Math.sin(outAngle - 0.4) * 5);
      ctx.lineTo(tipX - Math.cos(outAngle + 0.4) * 8, tipY - Math.sin(outAngle + 0.4) * 5);
      ctx.closePath();
      ctx.fillStyle = `rgba(251,191,36,${0.5 + density * 0.4})`; ctx.fill();
    }

    // Sensor dots (only on sensors layer)
    if (venueMapLayer === 'sensors') {
      const sdist = baseR * 0.85;
      const sx = cx + Math.cos(midAngle) * sdist;
      const sy = cy + Math.sin(midAngle) * ry / baseR * sdist;
      const sColor = z.lidar > 95 ? '#2aa198' : z.lidar > 80 ? '#b58900' : '#dc322f';
      ctx.beginPath(); ctx.arc(sx, sy, 5 * venueMapZoom, 0, Math.PI * 2);
      ctx.fillStyle = sColor; ctx.fill();
      ctx.beginPath(); ctx.arc(sx, sy, 10 * venueMapZoom, 0, Math.PI * 2);
      ctx.strokeStyle = sColor; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.4; ctx.stroke();
      ctx.globalAlpha = 1.0;
    }
  });

  // ── COLOR LEGEND (top-right) ──
  const legX = w - 220, legY = 15;
  let legendItems = [];
  let legendTitle = '';

  if (venueMapLayer === 'density') {
    legendTitle = 'CROWD DENSITY';
    legendItems = [
      { color: 'rgba(52,211,153,0.5)', label: '< 60% — Safe' },
      { color: 'rgba(251,191,36,0.5)', label: '60–85% — Warning' },
      { color: 'rgba(239,68,68,0.5)', label: '> 85% — Critical' },
    ];
  } else if (venueMapLayer === 'flow') {
    legendTitle = 'MOVEMENT FLOW';
    legendItems = [
      { color: 'hsla(120,70%,40%,0.45)', label: '< 1.5 m/s — Slow' },
      { color: 'hsla(60,70%,40%,0.45)', label: '1.5–3.0 m/s — Normal' },
      { color: 'hsla(0,70%,40%,0.45)', label: '> 3.0 m/s — Congested' },
    ];
  } else {
    legendTitle = 'SENSOR HEALTH';
    legendItems = [
      { color: '#2aa198', label: '> 95% — Excellent' },
      { color: '#b58900', label: '80–95% — Degraded' },
      { color: '#dc322f', label: '< 80% — Critical' },
    ];
  }

  const legW = 200, legH = 22 + legendItems.length * 22 + 8;
  ctx.fillStyle = 'rgba(253,246,227,0.9)';
  ctx.beginPath(); ctx.roundRect(legX, legY, legW, legH, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.1)'; ctx.lineWidth = 1; ctx.stroke();

  ctx.fillStyle = '#000'; ctx.font = 'bold 11px Inter'; ctx.textAlign = 'left';
  ctx.fillText(legendTitle, legX + 12, legY + 18);

  legendItems.forEach((item, i) => {
    const iy = legY + 34 + i * 22;
    // Color swatch
    ctx.fillStyle = item.color;
    ctx.beginPath(); ctx.roundRect(legX + 12, iy - 6, 14, 14, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 0.5; ctx.stroke();
    // Label
    ctx.fillStyle = '#586e75'; ctx.font = '11px Inter';
    ctx.fillText(item.label, legX + 32, iy + 5);
  });

  // ── STATS PANEL (bottom-left) ──
  const totalCrowd = activeZones.reduce((s, z) => s + z.crowd, 0);
  const totalCap = activeZones.reduce((s, z) => s + z.capacity, 0);
  const avgTemp = activeZones.reduce((s, z) => s + z.temp, 0) / activeZones.length;
  const panelX = 20, panelY = h - 110;
  ctx.fillStyle = 'rgba(253,246,227,0.85)'; 
  ctx.beginPath(); ctx.roundRect(panelX, panelY, 260, 95, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.1)'; ctx.lineWidth = 1; ctx.stroke();

  ctx.fillStyle = '#000'; ctx.font = 'bold 12px Inter'; ctx.textAlign = 'left';
  ctx.fillText('VENUE STATS', panelX + 12, panelY + 20);
  ctx.font = '11px Inter'; ctx.fillStyle = '#586e75';
  ctx.fillText(`Total Occupancy: ${totalCrowd.toLocaleString()} / ${totalCap.toLocaleString()}`, panelX + 12, panelY + 40);
  ctx.fillText(`Avg Temperature: ${avgTemp.toFixed(1)}°C`, panelX + 12, panelY + 56);
  ctx.fillText(`Layer: ${venueMapLayer.charAt(0).toUpperCase() + venueMapLayer.slice(1)} · Zoom: ${venueMapZoom.toFixed(1)}x · Rot: ${Math.round(venueMapRotation * 180 / Math.PI) % 360}°`, panelX + 12, panelY + 72);
  ctx.fillText(`Active Zones: ${activeZones.length} / ${ZONES.length}`, panelX + 12, panelY + 88);
}

// ═══════════════════ ANALYTICS (ZONE-WISE) ═══════════════════
function initAnalytics() {
  // Zone chip clicks
  document.getElementById('analytics-zone-chips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    document.querySelectorAll('#analytics-zone-chips .chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    currentAnalyticsZone = chip.dataset.zone;
    renderAllAnalyticsCharts();
  });

  // Dataset selector
  document.getElementById('pca-dataset-select').addEventListener('change', (e) => {
    currentDataset = e.target.value;
    renderAllAnalyticsCharts();
  });

  document.getElementById('nav-analytics').addEventListener('click', () => {
    setTimeout(renderAllAnalyticsCharts, 50);
  });
}

function renderAllAnalyticsCharts() {
  renderZoneLineChart();
  renderVarianceChart();
  renderHeatmap();
  renderHistorical();
}

function renderZoneLineChart() {
  const canvas = document.getElementById('chart-pca-full');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.parentElement.clientWidth - 40;
  canvas.width = w; canvas.height = 280;
  ctx.clearRect(0, 0, w, 280);

  const titles = { crowd: 'Live Crowd Density by Zone', thermal: 'Live Thermal Trends (°C)', lidar: 'Live LiDAR Point Cloud Density' };
  document.getElementById('analytics-chart-title').textContent = `Real-Time Telemetry — ${titles[currentDataset]}`;

  let zones = currentAnalyticsZone === 'all' ? [...ZONES] : ZONES.filter(z => z.id === currentAnalyticsZone);
  if (zones.length === 0) zones = [...ZONES];

  if(!window.ZONE_HISTORY) return; // Wait for live updates to seed arrays
  
  let maxVal = 0, minVal = 999999;
  zones.forEach(z => {
      const hist = window.ZONE_HISTORY[z.id]?.[currentDataset] || [];
      const mmax = Math.max(...hist);
      const mmin = Math.min(...hist);
      if(mmax > maxVal) maxVal = mmax;
      if(mmin < minVal) minVal = mmin;
  });
  
  if(currentDataset === 'crowd') { maxVal *= 1.1; minVal *= 0.9; }
  else { maxVal += 2; minVal -= 2; }
  if(minVal < 0) minVal = 0;
  if(maxVal === 0 || maxVal === -Infinity) maxVal = 100;

  const chartH = 230, offsetY = 20, offsetX = 50;
  const range = maxVal - minVal || 1;

  // Grid
  ctx.strokeStyle = 'rgba(148,163,184,0.06)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = offsetY + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(offsetX, y); ctx.lineTo(w - 10, y); ctx.stroke();
    ctx.fillStyle = 'rgba(148,163,184,0.4)'; ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'right';
    const val = maxVal - (range / 4) * i;
    const label = currentDataset === 'thermal' ? val.toFixed(1) + '°' : Math.round(val).toLocaleString();
    ctx.fillText(label, offsetX - 6, y + 4);
  }

  // Draw lines
  const ptsCount = 30; // 30 history points
  const xStep = (w - offsetX - 20) / (ptsCount - 1);
  ctx.lineJoin = 'round';

  zones.forEach((z) => {
    const color = ZONE_COLORS[ZONES.indexOf(z)] || '#268bd2';
    const hist = window.ZONE_HISTORY[z.id]?.[currentDataset] || Array(ptsCount).fill(minVal);
    
    // Draw Stroke
    ctx.beginPath();
    hist.forEach((val, i) => {
       const x = offsetX + i * xStep;
       const y = offsetY + chartH - ((val - minVal) / range) * chartH;
       if(i===0) ctx.moveTo(x,y);
       else ctx.lineTo(x,y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    
    // Draw Fill gradient
    const fillPath = new Path2D();
    hist.forEach((val, i) => {
       const x = offsetX + i * xStep;
       const y = offsetY + chartH - ((val - minVal) / range) * chartH;
       if(i===0) fillPath.moveTo(x,y);
       else fillPath.lineTo(x,y);
    });
    fillPath.lineTo(offsetX + (hist.length-1)*xStep, offsetY + chartH);
    fillPath.lineTo(offsetX, offsetY + chartH);
    
    const grad = ctx.createLinearGradient(0, offsetY, 0, offsetY+chartH);
    grad.addColorStop(0, color + '33'); // 20% opacity
    grad.addColorStop(1, color + '00'); // 0% opacity
    ctx.fillStyle = grad;
    ctx.fill(fillPath);
  });

  // Zone info strip
  const strip = document.getElementById('zone-info-strip');
  strip.innerHTML = zones.map((z) => {
    const density = (z.crowd / z.capacity * 100).toFixed(0);
    const lastVal = window.ZONE_HISTORY[z.id]?.['crowd'].slice(-1)[0] || z.crowd;
    return `<div class="zone-info-item"><span class="zone-info-dot" style="background:${ZONE_COLORS[ZONES.indexOf(z)]}"></span><span class="zone-info-name">${z.name}</span><span class="zone-info-val">${density}% full · ${lastVal.toLocaleString()} ppl</span></div>`;
  }).join('');
}

function renderVarianceChart() {
  const canvas = document.getElementById('chart-variance');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.parentElement.clientWidth - 40;
  canvas.width = w; canvas.height = 230; ctx.clearRect(0, 0, w, 230);
  const bars = currentDataset === 'crowd' ? [42, 28, 15, 8, 4, 2, 1] : currentDataset === 'thermal' ? [51, 22, 12, 8, 4, 2, 1] : [38, 31, 14, 9, 5, 2, 1];
  const barW = (w - 60) / bars.length - 8;
  const colors = { crowd: ['#268bd2', '#268bd2'], thermal: ['#d33682', '#d33682'], lidar: ['#2aa198', '#2aa198'] };
  bars.forEach((v, i) => {
    const x = 40 + i * (barW + 8), bh = (v / 55) * 190;
    const grad = ctx.createLinearGradient(x, 220 - bh, x, 220);
    grad.addColorStop(0, colors[currentDataset][0]); grad.addColorStop(1, colors[currentDataset][1]);
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(x, 220 - bh, barW, bh, [4, 4, 0, 0]); ctx.fill();
    ctx.fillStyle = 'rgba(148,163,184,0.5)'; ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'center';
    ctx.fillText(`PC${i + 1}`, x + barW / 2, 232);
    ctx.fillStyle = colors[currentDataset][0]; ctx.fillText(`${v}%`, x + barW / 2, 215 - bh);
  });
}

function renderHeatmap() {
  const canvas = document.getElementById('chart-heatmap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.parentElement.clientWidth - 40;
  canvas.width = w; canvas.height = 230; ctx.clearRect(0, 0, w, 230);
  const labels = currentDataset === 'thermal' ? ['Temp', 'Humid', 'Flow', 'HVAC', 'Crowd', 'Time'] : currentDataset === 'lidar' ? ['Points', 'Range', 'Angle', 'Reflc', 'Noise', 'Dens'] : ['Density', 'Temp', 'Flow', 'Queue', 'LiDAR', 'Noise'];
  const n = labels.length, cellW = (w - 80) / n, cellH = 28, offsetX = 60, offsetY = 20;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const val = r === c ? 1 : rand(-0.5, 0.9);
      const hue = val > 0 ? (currentDataset === 'thermal' ? 340 : currentDataset === 'lidar' ? 190 : 250) : 0;
      ctx.fillStyle = `hsl(${hue}, ${Math.abs(val) * 70}%, ${15 + (1 - Math.abs(val)) * 15}%)`;
      ctx.fillRect(offsetX + c * cellW, offsetY + r * cellH, cellW - 2, cellH - 2);
      ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.abs(val) * 0.5})`; ctx.font = '9px JetBrains Mono'; ctx.textAlign = 'center';
      ctx.fillText(val.toFixed(2), offsetX + c * cellW + cellW / 2, offsetY + r * cellH + cellH / 2 + 3);
    }
    ctx.fillStyle = 'rgba(148,163,184,0.5)'; ctx.font = '10px Inter'; ctx.textAlign = 'right';
    ctx.fillText(labels[r], offsetX - 6, offsetY + r * cellH + cellH / 2 + 3);
  }
  labels.forEach((l, i) => { ctx.fillStyle = 'rgba(148,163,184,0.5)'; ctx.font = '9px Inter'; ctx.textAlign = 'center'; ctx.fillText(l, offsetX + i * cellW + cellW / 2, offsetY - 4); });
}

function renderHistorical() {
  const canvas = document.getElementById('chart-historical');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.parentElement.clientWidth - 40;
  canvas.width = w; canvas.height = 240; ctx.clearRect(0, 0, w, 240);
  const zones = currentAnalyticsZone === 'all' ? ZONES.filter(z => z.id !== 'parking-b').slice(0, 4) : ZONES.filter(z => z.id === currentAnalyticsZone);
  
  // Use live ZONE_HISTORY data instead of random generation
  zones.forEach((z, idx) => {
    const hist = window.ZONE_HISTORY?.[z.id]?.crowd || generateTimeSeries(30, z.crowd, z.crowd * 0.05);
    const maxV = z.capacity * 1.1;
    const pts = hist.map((v, i) => [(i / (hist.length - 1)) * (w - 50) + 30, 225 - ((v / maxV) * 200)]);
    const color = ZONE_COLORS[ZONES.indexOf(z)];
    drawLine(ctx, pts, color, 2, false);
    ctx.fillStyle = color; ctx.font = 'bold 10px Inter'; ctx.textAlign = 'left';
    const lastPt = pts[pts.length - 1];
    ctx.fillText(z.name, lastPt[0] - 60, lastPt[1] - 8);
  });
}

// ═══════════════════ DISPATCH (ENHANCED) ═══════════════════
const dispatchData = [
  { id: 'DSP-001', zone: 'West Concourse', type: 'Crowd Control', count: 6, priority: 'Critical', eta: '2 min', status: 'En Route' },
  { id: 'DSP-002', zone: 'East Concourse', type: 'Medical', count: 3, priority: 'High', eta: '4 min', status: 'Dispatched' },
  { id: 'DSP-003', zone: 'Section 200-220', type: 'Cleaning', count: 2, priority: 'Low', eta: '12 min', status: 'Pending' },
  { id: 'DSP-004', zone: 'VIP Lounge', type: 'Security', count: 4, priority: 'Medium', eta: '6 min', status: 'En Route' },
  { id: 'DSP-005', zone: 'South Gate', type: 'Maintenance', count: 2, priority: 'Medium', eta: '15 min', status: 'Pending' },
  { id: 'DSP-006', zone: 'North Gate', type: 'Crowd Control', count: 5, priority: 'High', eta: '3 min', status: 'Dispatched' },
];

function initDispatch() {
  renderDispatchTable();

  // Stepper buttons
  document.querySelectorAll('.stepper-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('.stepper-val');
      let val = parseInt(input.value) + parseInt(btn.dataset.dir);
      val = Math.max(0, Math.min(50, val));
      input.value = val;
      updateDispatchTotal();
    });
  });

  // Input change
  document.querySelectorAll('.stepper-val').forEach(input => {
    input.addEventListener('change', updateDispatchTotal);
  });

  document.getElementById('btn-new-dispatch').addEventListener('click', () => { document.getElementById('modal-dispatch').classList.remove('hidden'); });
  document.getElementById('modal-dispatch-close').addEventListener('click', closeDispatchModal);
  document.getElementById('dispatch-cancel').addEventListener('click', closeDispatchModal);

  document.getElementById('dispatch-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const zone = document.getElementById('dispatch-zone').value;
    const priority = document.getElementById('dispatch-priority').value;
    if (!zone) return;
    const staffCounts = {
      security: parseInt(document.getElementById('staff-security').value) || 0,
      medical: parseInt(document.getElementById('staff-medical').value) || 0,
      crowd: parseInt(document.getElementById('staff-crowd').value) || 0,
      maintenance: parseInt(document.getElementById('staff-maintenance').value) || 0,
      cleaning: parseInt(document.getElementById('staff-cleaning').value) || 0,
    };
    const totalStaff = Object.values(staffCounts).reduce((a, b) => a + b, 0);
    if (totalStaff === 0) { alert('Please allocate at least 1 staff member.'); return; }

    // Create dispatches for each type
    Object.entries(staffCounts).forEach(([type, count]) => {
      if (count > 0) {
        const typeLabel = STAFF_TYPES.find(t => t.key === type)?.label || type;
        dispatchData.unshift({
          id: `DSP-${String(dispatchData.length + 1).padStart(3, '0')}`,
          zone, type: typeLabel, count, priority, eta: `${randInt(2, 15)} min`, status: 'Dispatched'
        });
        // Update zone staff allocation
        const zoneId = ZONES.find(z => z.name === zone)?.id;
        if (zoneId && zoneStaff[zoneId]) { zoneStaff[zoneId][type] += count; }
      }
    });

    renderDispatchTable();
    renderCrowdHotspots();
    renderManpowerGrid();
    closeDispatchModal();
    document.getElementById('dispatch-form').reset();
    updateDispatchTotal();
  });

  document.getElementById('nav-dispatch').addEventListener('click', () => {
    setTimeout(() => {
      renderCrowdHotspots();
      renderManpowerGrid();
      renderDispatchMap();
    }, 50);
  });
}

function updateDispatchTotal() {
  const total = ['security', 'medical', 'crowd', 'maintenance', 'cleaning']
    .reduce((sum, key) => sum + (parseInt(document.getElementById(`staff-${key}`).value) || 0), 0);
  document.getElementById('dispatch-total-bar').innerHTML = `Total staff to deploy: <strong>${total}</strong>`;
}

function closeDispatchModal() { document.getElementById('modal-dispatch').classList.add('hidden'); }

function renderDispatchTable() {
  document.getElementById('dispatch-tbody').innerHTML = dispatchData.map(d => {
    const pClass = d.priority.toLowerCase();
    const sClass = d.status.toLowerCase().replace(/\s+/g, '-');
    return `<tr>
      <td><span style="font-family:var(--font-mono);color:var(--accent-primary)">${d.id}</span></td>
      <td>${d.zone}</td>
      <td>${d.type}</td>
      <td style="font-family:var(--font-mono);font-weight:700">${d.count}</td>
      <td><span class="priority-badge priority-badge--${pClass}">${d.priority}</span></td>
      <td style="font-family:var(--font-mono)">${d.eta}</td>
      <td><span class="status-tag status-tag--${sClass}">${d.status}</span></td>
    </tr>`;
  }).join('');
}

// ─── CROWD HOTSPOTS + STAFF RECOMMENDATIONS ───
function renderCrowdHotspots() {
  const sorted = [...ZONES].filter(z => z.id !== 'parking-b').sort((a, b) => (b.crowd / b.capacity) - (a.crowd / a.capacity));
  const list = document.getElementById('crowd-hotspot-list');
  const protoTxt = window.ACTIVE_PROTOCOL || '✅ Normal Entry';
  const protoTitle = protoTxt.replace(/[^a-zA-Z ]/g, '').trim();

  list.innerHTML = sorted.map((z, i) => {
    const density = z.crowd / z.capacity;
    const staffNeeds = getStaffRecommendation(z, density, protoTitle);
    
    // Smoothly deploy or pull back staff based on live recommendations
    staffNeeds.forEach(need => {
       const key = STAFF_TYPES.find(t => t.label === need.label.replace('Emergency ', ''))?.key;
       if (key && zoneStaff[z.id][key] < 30) {
           if(Math.random() > 0.4) zoneStaff[z.id][key] += 1; // Deploy
       }
    });
    
    if (density < 0.1) {
       Object.keys(zoneStaff[z.id]).forEach(k => {
           if(zoneStaff[z.id][k] > 0 && Math.random() > 0.2) zoneStaff[z.id][k] -= 1; // Pull back
       });
    }

    return `<div class="hotspot-item">
      <span class="hotspot-rank rank-${i + 1}">${i + 1}</span>
      <div class="hotspot-info">
        <div class="hotspot-zone">${z.name} <span style="font-size:0.7em; opacity:0.7">[${protoTitle} mode]</span></div>
        <div class="hotspot-density">${(density * 100).toFixed(0)}% capacity · ${z.crowd.toLocaleString()} ppl</div>
        <div class="hotspot-staff-suggest">${staffNeeds.map(s => `<span class="hotspot-staff-tag" style="background:var(--accent-primary-hover, rgba(0,0,0,0.1)); color:#000000; font-weight:700;">${s.icon} +${s.count} ${s.label}</span>`).join('')}</div>
      </div>
    </div>`;
  }).join('');
}

function renderManpowerGrid() {
  const grid = document.getElementById('manpower-zone-grid');
  grid.innerHTML = ZONES.filter(z => z.id !== 'parking-b').map(z => {
    const s = zoneStaff[z.id];
    const total = Object.values(s).reduce((a, b) => a + b, 0);
    return `<div class="manpower-zone-card">
      <div class="manpower-zone-header"><span class="manpower-zone-name">${z.name}</span><span class="manpower-zone-total">${total} staff</span></div>
      <div class="manpower-bars">
        ${STAFF_TYPES.map(t => `<div class="manpower-bar-item"><span class="manpower-bar-label">${t.icon}</span><span class="manpower-bar-count" style="color:${t.color}">${s[t.key]}</span></div>`).join('')}
      </div>
    </div>`;
  }).join('');
}

let dispatchMapRotation = 0;
function renderDispatchMap() {
  const canvas = document.getElementById('dispatch-map-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const parent = canvas.parentElement;
  canvas.width = parent.clientWidth - 40; canvas.height = 380;
  
  dispatchMapRotation += 0.01;
  drawVenueLayout(ctx, canvas.width, canvas.height, dispatchMapRotation);
}

// ═══════════════════ EDGE NODES ═══════════════════
function initEdgeNodes() {
  const nodes = [
    { id: 'TE960M-001', loc: 'North Gate', status: 'online', cpu: 62, gpu: 78, mem: 54, temp: 52, ros: 'Active', lidar: '98.2%' },
    { id: 'TE960M-002', loc: 'South Gate', status: 'online', cpu: 45, gpu: 61, mem: 48, temp: 48, ros: 'Active', lidar: '99.1%' },
    { id: 'TE960M-003', loc: 'East Concourse', status: 'online', cpu: 71, gpu: 84, mem: 67, temp: 58, ros: 'Active', lidar: '97.8%' },
    { id: 'TE960M-004', loc: 'West Concourse', status: 'warning', cpu: 88, gpu: 92, mem: 81, temp: 71, ros: 'Degraded', lidar: '82.4%' },
    { id: 'TE960M-005', loc: 'Section 100-120', status: 'online', cpu: 38, gpu: 55, mem: 42, temp: 44, ros: 'Active', lidar: '99.5%' },
    { id: 'TE960M-006', loc: 'Section 200-220', status: 'online', cpu: 52, gpu: 68, mem: 51, temp: 50, ros: 'Active', lidar: '98.7%' },
    { id: 'TE960M-007', loc: 'VIP Lounge', status: 'online', cpu: 29, gpu: 41, mem: 35, temp: 40, ros: 'Active', lidar: '99.8%' },
    { id: 'TE960M-008', loc: 'Parking Level B', status: 'offline', cpu: 0, gpu: 0, mem: 0, temp: 0, ros: 'Offline', lidar: '—' },
  ];
  const barColor = (v) => v < 50 ? '#34d399' : v < 75 ? '#fbbf24' : '#ef4444';
  document.getElementById('edge-grid').innerHTML = nodes.map(n => `<div class="edge-card">
    <div class="edge-card-header"><div><div class="edge-card-title">${n.loc}</div><div class="edge-card-id">${n.id}</div></div><span class="edge-status-badge edge-status-badge--${n.status}">${n.status.toUpperCase()}</span></div>
    <div class="edge-metrics">
      <div class="edge-metric"><span class="edge-metric-label">CPU</span><span class="edge-metric-value">${n.cpu}%</span><div class="edge-metric-bar"><div class="edge-metric-bar-fill" style="width:${n.cpu}%;background:${barColor(n.cpu)}"></div></div></div>
      <div class="edge-metric"><span class="edge-metric-label">GPU</span><span class="edge-metric-value">${n.gpu}%</span><div class="edge-metric-bar"><div class="edge-metric-bar-fill" style="width:${n.gpu}%;background:${barColor(n.gpu)}"></div></div></div>
      <div class="edge-metric"><span class="edge-metric-label">Memory</span><span class="edge-metric-value">${n.mem}%</span><div class="edge-metric-bar"><div class="edge-metric-bar-fill" style="width:${n.mem}%;background:${barColor(n.mem)}"></div></div></div>
      <div class="edge-metric"><span class="edge-metric-label">Temp</span><span class="edge-metric-value">${n.temp}°C</span><div class="edge-metric-bar"><div class="edge-metric-bar-fill" style="width:${n.temp}%;background:${barColor(n.temp)}"></div></div></div>
      <div class="edge-metric"><span class="edge-metric-label">ROS2 Node</span><span class="edge-metric-value" style="color:${n.ros === 'Active' ? '#34d399' : n.ros === 'Degraded' ? '#fbbf24' : '#ef4444'}">${n.ros}</span></div>
      <div class="edge-metric"><span class="edge-metric-label">LiDAR Acc.</span><span class="edge-metric-value">${n.lidar}</span></div>
    </div>
  </div>`).join('');
}

// ═══════════════════ SQA DOCS ═══════════════════
function initSQA() {
  const docs = [
    {
      id: 'URS', title: 'User Requirements Specification', version: 'v2.4', status: 'Approved', date: '2026-03-15', color: '#34d399',
      content: `<h3>1. Purpose</h3><p>This URS defines the user-level requirements for VenueSync deployed at MetLife Stadium.</p><h3>2. Key Requirements</h3><table class="doc-table"><thead><tr><th>ID</th><th>Requirement</th><th>Priority</th></tr></thead><tbody><tr><td>URS-001</td><td>Live crowd density heatmap with \u22642s latency</td><td>Critical</td></tr><tr><td>URS-002</td><td>Predict crowd surges \u226515min in advance with \u226585% accuracy</td><td>Critical</td></tr><tr><td>URS-003</td><td>Staff dispatch delivered within 5 seconds</td><td>High</td></tr><tr><td>URS-004</td><td>Amenity wait times accurate within \u00b130s</td><td>High</td></tr></tbody></table>`
    },
    {
      id: 'SRS', title: 'Software Requirements Specification', version: 'v3.1', status: 'Approved', date: '2026-04-20', color: '#34d399',
      content: `<h3>1. System Architecture</h3><p>Distributed edge-cloud architecture. Edge nodes (NVIDIA Jetson Orin Nano TE960M-A1) process sensor data locally via ROS2 pub/sub.</p><h3>2. PCA Analytics Engine</h3><p>Multi-column telemetry via sklearn PCA to reduce dimensionality and identify surge patterns. Pipeline ingests pandas DataFrames with \u226540 feature columns per 5-second interval.</p><h3 style="color:#fbbf24">\u23f3 Status: Drafted per commit <code>i7j8k9l</code>. Awaiting final vetting per Master QAM protocols.</h3>`
    },
    {
      id: 'SDD', title: 'Software Design Description', version: 'v1.8', status: 'Approved', date: '2026-04-20', color: '#34d399',
      content: `<h3>1. Component Design</h3><p>Each Jetson runs containerized stack: sensor drivers \u2192 fusion \u2192 local inference \u2192 ROS2 publisher.</p><h3>2. Database Schema</h3><table class="doc-table"><thead><tr><th>Table</th><th>Description</th><th>Retention</th></tr></thead><tbody><tr><td>telemetry_raw</td><td>Raw sensor readings (5s)</td><td>7 days</td></tr><tr><td>crowd_aggregates</td><td>Zone crowd counts (1min)</td><td>90 days</td></tr><tr><td>dispatch_log</td><td>Staff dispatch history</td><td>1 year</td></tr><tr><td>pca_predictions</td><td>Surge prediction outputs</td><td>30 days</td></tr></tbody></table><h3 style="color:#fbbf24">\u23f3 Status: Drafted per commit <code>m0n1o2p</code>. Submitted for final QA vetting.</h3>`
    },
    {
      id: 'ADR', title: 'Phase 2 \u2014 Architecture Decisions', version: 'v1.0', status: 'Finalized', date: '2026-04-20', color: '#22d3ee',
      content: `<h3>Phase 2: Dynamic Wayfinding & App Integration</h3><p>Builds upon the Phase 1 telemetry foundation. Focus: translating raw crowd density data into actionable, user-facing features.</p><h3>ADR-001: Backend Real-Time Bridge</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>Python FastAPI microservice with WebSockets</td></tr><tr><td><strong>Rationale</strong></td><td>Natively supports async ops. Integrates with existing pandas/sklearn pipeline. Sub-second latency push to clients.</td></tr></tbody></table><h3>ADR-002: Wayfinding Algorithm</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>Modified A* (A-Star) search algorithm</td></tr><tr><td><strong>Rationale</strong></td><td>Standard A* calculates shortest physical distance. Modified version dynamically weights path nodes using live PCA crowd density. High-density nodes increase traversal cost, routing users through longer but faster paths.</td></tr></tbody></table><h3>ADR-003: Frontend Application</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>React Native cross-platform mobile client</td></tr><tr><td><strong>Rationale</strong></td><td>Feature parity across iOS/Android from single codebase. Critical for large-scale stadium deployment with fragmented device types.</td></tr></tbody></table>`
    },
    {
      id: 'ADR3', title: 'Phase 3 \u2014 Architecture Decisions', version: 'v1.0', status: 'Finalized', date: '2026-04-20', color: '#f472b6',
      content: `<h3>Phase 3: Frictionless Amenities & Predictive Operations</h3><p>Closes the loop on the physical attendee experience by integrating concession telemetry and automated staff deployment.</p><h3>ADR-004: Queue Telemetry Processing</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>Localized optical sensors at high-traffic concession stands</td></tr><tr><td><strong>Rationale</strong></td><td>Edge nodes publish simple line-length arrays over existing ROS2 network. Low latency, anonymous data. No full camera feeds (bandwidth + privacy).</td></tr></tbody></table><h3>ADR-005: Micro-Fulfillment POS</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>Standardized API for decentralized locker pickups with QR unlock codes</td></tr><tr><td><strong>Rationale</strong></td><td>Fans order via React Native app (Phase 2), receive QR for instant pickup. Bypasses traditional registers for high-throughput items.</td></tr></tbody></table><h3>ADR-006: Predictive Dispatch Logic</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>Threshold-based alert system using historical data + live PCA feeds</td></tr><tr><td><strong>Rationale</strong></td><td>If predicted wait time W = L/(&lambda;&middot;&mu;) exceeds target KPI, system auto-dispatches nearest operational team via smart-radio alerts.</td></tr></tbody></table>`
    },
    {
      id: 'ADR4', title: 'Phase 4 \u2014 Architecture Decisions', version: 'v1.0', status: 'Finalized', date: '2026-04-20', color: '#fb923c',
      content: `<h3>Phase 4: FTS Validation & System Integration</h3><p>Transitions the project from development to physical reality. Validates hardware, messaging, and algorithms in a controlled live environment at the FTS.</p><h3>ADR-007: Physical Stress Testing</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>Full-load simulation at FTS with Chandru, Prithvi, and Gyanesh</td></tr><tr><td><strong>Rationale</strong></td><td>Simulated inputs insufficient for final sign-off. Hardware must process actual physical throughput via live optical and telemetry data into TE960M-A1 modules.</td></tr></tbody></table><h3>ADR-008: Quality Assurance Closure</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>Submit comprehensive Master QAM and all test cards for executive approval</td></tr><tr><td><strong>Rationale</strong></td><td>Deployment strictly gated. URS, SRS, SDD, and deployment checklists must undergo final vetting by Ma'am per established engineering and safety standards.</td></tr></tbody></table><h3>ADR-009: Network Resilience Validation</h3><table class="doc-table"><thead><tr><th>Aspect</th><th>Detail</th></tr></thead><tbody><tr><td><strong>Decision</strong></td><td>Artificial network degradation during ROS2 stress test</td></tr><tr><td><strong>Rationale</strong></td><td>Ensure pub/sub nodes seamlessly recover. Packet drop rate must remain P<sub>drop</sub> < 0.01% under noisy stadium network conditions.</td></tr></tbody></table>`
    },
  ];
  const list = document.getElementById('sqa-doc-list');
  list.innerHTML = docs.map((d, i) => `<li class="sqa-doc-item" data-idx="${i}"><div class="sqa-doc-item-title">${d.title}</div><div class="sqa-doc-item-meta"><span>${d.version}</span><span style="color:${d.color}">${d.status}</span><span>${d.date}</span></div></li>`).join('');
  list.querySelectorAll('.sqa-doc-item').forEach(item => {
    item.addEventListener('click', () => {
      list.querySelectorAll('.sqa-doc-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      const d = docs[item.dataset.idx];
      document.getElementById('sqa-doc-title').textContent = d.title;
      const badge = document.getElementById('sqa-doc-status');
      badge.textContent = d.status; badge.style.background = `${d.color}22`; badge.style.color = d.color;
      document.getElementById('sqa-doc-content').innerHTML = d.content;
    });
  });
}

// ═══════════════════ PHASE TASK TRACKER ═══════════════════
const phaseTasks = [
  // Phase 1 — Edge Node Deployment (executed)
  { id: '1.1', title: 'Hardware Initialization', status: 'completed', phase: 1,
    desc: 'Flash and configure NVIDIA Jetson Orin Nano (TE960M-A1) modules. Install Ubuntu 24.04, resolve any L4T service dependencies, and configure JetPack 6.x.',
    deps: [], icon: '\ud83d\udd27', verify: 'PASS' },
  { id: '1.2', title: 'SQA Documentation', status: 'completed', phase: 1,
    desc: 'Draft and submit the SRS and SDD documents for the Phase 1 sensor network. Ensure formatting aligns with the Master QAM standards before proceeding to code.',
    deps: [], icon: '\ud83d\udcc4', verify: 'PASS' },
  { id: '1.3', title: 'ROS2 Workspace Setup', status: 'completed', phase: 1,
    desc: 'Initialize the ROS2 workspace on the edge nodes. Create the primary publisher nodes for handling simulated thermal and LiDAR inputs.',
    deps: ['1.1'], icon: '\ud83c\udf10', verify: 'PASS' },
  { id: '1.4', title: 'Telemetry Ingestion Pipeline', status: 'completed', phase: 1,
    desc: 'Develop the central Python ingestion script. Configure SQL database schemas for logging, and integrate pandas and sklearn pipelines to perform PCA on incoming ROS2 data streams.',
    deps: ['1.3', '1.2'], icon: '\ud83d\udcca', verify: 'PASS' },
  // Phase 2 — Dynamic Wayfinding & App Integration (EXECUTED)
  { id: '2.1', title: 'SQA Documentation', status: 'completed', phase: 2,
    desc: 'Draft the SRS and SDD for the Phase 2 mobile client and routing backend. Ensure compliance with the Master Quality Assurance Manual (QAM) and submit for final administrative vetting before proceeding to code.',
    deps: ['1.4'], icon: '\ud83d\udcc4', verify: 'PENDING' },
  { id: '2.2', title: 'FastAPI WebSocket Server', status: 'completed', phase: 2,
    desc: 'Initialize the FastAPI backend. Create WebSocket endpoints configured to subscribe to the processed telemetry data stored in the SQL database during Phase 1.',
    deps: ['2.1'], icon: '\u26a1', verify: 'PASS' },
  { id: '2.3', title: 'Dynamic A* Routing Engine', status: 'completed', phase: 2,
    desc: 'Implement the Python-based routing logic. Map the stadium concourses as a node graph and tie edge weights directly to the live PCA telemetry stream.',
    deps: ['2.2'], icon: '\ud83d\uddef\ufe0f', verify: 'PASS' },
  { id: '2.4', title: 'React Native Scaffold', status: 'completed', phase: 2,
    desc: 'Initialize the React Native application. Implement the base map UI component capable of rendering the stadium layout and rendering the paths generated by the routing engine.',
    deps: ['2.2'], icon: '\ud83d\udcf1', verify: 'PASS' },
  // Phase 3 — Frictionless Amenities & Predictive Operations (EXECUTED)
  { id: '3.1', title: 'Predictive Queue Modeling', status: 'completed', phase: 3,
    desc: 'Implement the Python logic to calculate real-time queue friction. Apply the wait time estimation formula W = L / (\u03bb \u00b7 \u03bc) where L is line length from optical sensors, \u03bb is arrival rate, and \u03bc is service rate.',
    deps: ['2.3'], icon: '\ud83d\udcc8', verify: 'PASS' },
  { id: '3.2', title: 'POS API Integration', status: 'completed', phase: 3,
    desc: 'Develop the SQL schema and FastAPI endpoints for handling micro-fulfillment locker transactions and generating secure QR unlock codes.',
    deps: ['2.2'], icon: '\ud83d\uded2', verify: 'PASS' },
  { id: '3.3', title: 'Dispatch Control Node', status: 'completed', phase: 3,
    desc: 'Create a dedicated ROS2 subscriber node that listens to all venue telemetry and automatically publishes localized dispatch alerts to specific operational zones when thresholds are breached.',
    deps: ['3.1'], icon: '\ud83d\udce1', verify: 'PASS' },
  { id: '3.4', title: 'Field Testing Station (FTS)', status: 'completed', phase: 3,
    desc: 'Draft the logistics and technical setup documentation for Chandru, Prithvi, and Gyanesh to execute live throughput testing of the optical sensors and locker hardware at the FTS.',
    deps: ['3.2', '3.3'], icon: '\ud83e\uddea', verify: 'PASS' },
  // Phase 4 — FTS Validation & System Integration (EXECUTED)
  { id: '4.1', title: 'FTS Hardware Deployment', status: 'completed', phase: 4,
    desc: 'Transport and initialize the TE960M-A1 edge nodes and optical sensors at the Field Testing Station. Establish local network bridges and power configurations.',
    deps: ['3.4'], icon: '\ud83d\udce6', verify: 'PASS' },
  { id: '4.2', title: 'Live Telemetry Execution', status: 'completed', phase: 4,
    desc: 'Run the full ROS2 workspace (lidar_publisher_node, thermal_publisher_node, dispatch_control_node) while the team physically simulates queue and crowd movement. Monitor Python ingestion script and SQL database.',
    deps: ['4.1'], icon: '\ud83d\udcf6', verify: 'PASS' },
  { id: '4.3', title: 'Failover & Recovery Testing', status: 'completed', phase: 4,
    desc: 'Execute network degradation protocols. Verify FastAPI WebSocket server reconnects React Native mobile clients upon connection loss without crashing application state. Target: P_drop < 0.01%.',
    deps: ['4.2'], icon: '\ud83d\udee1\ufe0f', verify: 'PASS' },
  { id: '4.4', title: 'Final Administrative Vetting', status: 'completed', phase: 4,
    desc: 'Compile all physical test logs, finalize deployment checklists, and submit the complete QAM package to Ma\'am for the final operational go-ahead.',
    deps: ['4.3'], icon: '\u2705', verify: 'PASS' },
];

let activePhase = 0; // 0 = all, 1 = phase 1, 2 = phase 2

// Execution Log (commits from /execute 1)
const execCommits = [
  { wave: 1, hash: 'a1b2c3d', msg: 'Configured NVIDIA Jetson Orin Nano (TE960M-A1)', detail: 'Flashed Ubuntu 24.04, resolved L4T service boot sequence errors', tags: ['Ubuntu 24.04', 'L4T'] },
  { wave: 1, hash: 'e4f5g6h', msg: 'Installed JetPack 6.x environment', detail: 'Verified CUDA availability for localized edge processing', tags: ['JetPack 6.x', 'CUDA'] },
  { wave: 2, hash: 'i7j8k9l', msg: 'Drafted Phase 1 URS and SRS documents', detail: 'User Requirements & Software Requirements Specifications', tags: ['SQA', 'QAM'] },
  { wave: 2, hash: 'm0n1o2p', msg: 'Drafted SDD for edge-to-database telemetry flow', detail: 'Submitted for final QA vetting per Master QAM protocols', tags: ['SDD', 'QAM'] },
  { wave: 3, hash: 'q3r4s5t', msg: 'Initialized ROS2 workspace with publisher nodes', detail: 'Created lidar_publisher_node and thermal_publisher_node', tags: ['ROS2', 'Pub/Sub'] },
  { wave: 3, hash: 'u6v7w8x', msg: 'Implemented centralized ingestion script', detail: 'Integrated pandas for data structuring', tags: ['Python', 'pandas'] },
  { wave: 3, hash: 'y9z0a1b', msg: 'Deployed sklearn PCA dimensionality reduction', detail: 'Covariance matrix: C = (1/n-1) X^T X', tags: ['sklearn', 'PCA'] },
  { wave: 3, hash: 'c2d3e4f', msg: 'Configured principal component transform T = XW', detail: 'Dynamic arrays from ROS2 subscriber node', tags: ['PCA', 'ROS2'] },
  // Phase 4 — /execute 4
  { wave: 4, hash: 'j8k9l0m', msg: 'Initialized TE960M-A1 edge nodes at FTS', detail: 'Configured local power banks and bridged JetPack 6.x to isolated local network', tags: ['FTS', 'TE960M-A1'] },
  { wave: 4, hash: 'n1o2p3q', msg: 'Optical sensors and thermal cameras mounted', detail: 'Deployed at simulated gate choke points at Field Testing Station', tags: ['Optical', 'Thermal'] },
  { wave: 5, hash: 'r4s5t6u', msg: 'Live physical throughput simulation commenced', detail: 'Chandru + Prithvi executed queue formations; Gyanesh monitored ROS2 bandwidth at 30Hz', tags: ['ROS2', 'Live Test'] },
  { wave: 5, hash: 'v7w8x9y', msg: 'Physical crowd movement mapped through PCA pipeline', detail: 'Live multidimensional arrays processed via sklearn PCA and written to SQL database', tags: ['sklearn', 'SQL'] },
  { wave: 6, hash: 'z0a1b2c', msg: 'Artificial network degradation triggered', detail: 'Degradation protocols executed across FTS local network', tags: ['Failover', 'Network'] },
  { wave: 6, hash: 'd3e4f5g', msg: 'React Native client recovered seamlessly', detail: 'WebSocket re-established; A* routing pushed updated paths without hard refresh', tags: ['WebSocket', 'A*'] },
  { wave: 7, hash: 'h6i7j8k', msg: 'Compiled all physical test logs and FTS telemetry', detail: 'Covariance matrix data and deployment checklist finalized', tags: ['QAM', 'Test Logs'] },
  { wave: 7, hash: 'l9m0n1o', msg: 'Master QAM submitted to Ma\'am for sign-off', detail: 'Finalized URS, SRS, SDD packages. Official production sign-off received.', tags: ['QAM', 'Approved'] },
  // Phase 2 — /execute 2
  { wave: 8, hash: 'd4e5f6g', msg: 'Generated Phase 2 SRS and SDD for mobile client', detail: 'Software Requirements & Design specs for routing backend', tags: ['SQA', 'QAM'] },
  { wave: 8, hash: 'h7i8j9k', msg: 'Appended Phase 2 docs to Master QAM tracker', detail: 'All specs queued for final vetting and approval', tags: ['QAM', 'Tracking'] },
  { wave: 9, hash: 'l0m1n2o', msg: 'Initialized Python FastAPI microservice', detail: 'Backend real-time bridge for telemetry push to clients', tags: ['FastAPI', 'Python'] },
  { wave: 9, hash: 'p3q4r5s', msg: 'Configured async WebSocket endpoints', detail: 'Subscribed to processed PCA telemetry streaming from SQL database', tags: ['WebSocket', 'SQL'] },
  { wave: 10, hash: 't6u7v8w', msg: 'Constructed venue concourse directed graph', detail: 'Physical stadium layout mapped as graph structure for A* pathfinding', tags: ['A*', 'Graph'] },
  { wave: 10, hash: 'x9y0z1a', msg: 'Implemented dynamic A* cost function', detail: 'f(n) = g(n) + \u03b1\u00b7c(n) + h(n) where c(n) = live crowd density penalty', tags: ['A*', 'PCA'] },
  { wave: 11, hash: 'b2c3d4e', msg: 'Initialized React Native project', detail: 'iOS/Android cross-platform compatibility scaffold', tags: ['React Native', 'Mobile'] },
  { wave: 11, hash: 'f5g6h7i', msg: 'Built base map UI with live routing', detail: 'Client-side WebSockets ingesting and rendering live A* pathing', tags: ['Map UI', 'WebSocket'] },
  // Phase 3 — /execute 3
  { wave: 12, hash: 'j8k9l0m', msg: 'Implemented Python logic for real-time queue friction', detail: 'Queue friction calculation utilizing edge sensor inputs', tags: ['Python', 'Modeling'] },
  { wave: 12, hash: 'n1o2p3q', msg: 'Applied wait time estimation formula', detail: 'W = L / (\u03bb \u00b7 \u03bc) integrated into data pipeline', tags: ['Formula', 'Pipeline'] },
  { wave: 13, hash: 'r4s5t6u', msg: 'Developed SQL schema and POS FastAPI endpoints', detail: 'Micro-fulfillment locker transactions & secure QR generation', tags: ['FastAPI', 'POS'] },
  { wave: 13, hash: 'v7w8x9y', msg: 'Added Just Arabica premium beverage integrations', detail: 'Efficient database structuring to prioritize high-throughput orders', tags: ['SQL', 'Integration'] },
  { wave: 14, hash: 'z0a1b2c', msg: 'Created dedicated ROS2 dispatch_control_node', detail: 'Subscriber node for managing automated staff deployments', tags: ['ROS2', 'Dispatch'] },
  { wave: 14, hash: 'd3e4f5g', msg: 'Configured targeted smart-radio alerts', detail: 'Triggered automatically when queue threshold W is breached', tags: ['Alerts', 'Operations'] },
  { wave: 15, hash: 'h6i7j8k', msg: 'Drafted physical test card templates for FTS', detail: 'Aligned with Master Quality Assurance Manual', tags: ['QAM', 'Drafting'] },
  { wave: 15, hash: 'l9m0n1o', msg: 'Finalized FTS logistics for technical team', detail: 'Prepared setup for Chandru, Prithvi, and Gyanesh live run', tags: ['FTS', 'Logistics'] },
];

const verifyResults = [
  { id: '1.1', title: 'Hardware Readiness', status: 'pass', desc: 'TE960M-A1 handles simulated continuous load without thermal throttling.' },
  { id: '1.2', title: 'SQA Sign-off', status: 'pass', desc: 'All SQA documents (URS, SRS, SDD) approved. Master QAM signed off by Ma\'am.' },
  { id: '1.3', title: 'Messaging Integrity', status: 'pass', desc: 'ROS2 topics /venue/lidar/raw and /venue/thermal/raw broadcasting at 30Hz with zero packet loss.' },
  { id: '1.4', title: 'Data Pipeline', status: 'pass', desc: 'Telemetry frames with 50+ raw columns reduced to 3 principal components via sklearn pipeline.' },
  { id: '2.1', title: 'SQA Sign-off (P2)', status: 'pass', desc: 'Phase 2 SRS and SDD compiled. QAM fully cleared for physical staging.' },
  { id: '2.2', title: 'WebSocket Latency', status: 'pass', desc: 'Sub-100ms latency broadcasting live telemetry to 10,000 simulated client connections.' },
  { id: '2.3', title: 'Routing Accuracy', status: 'pass', desc: 'Path recalculation under 50ms when crowd density heavily penalizes c(n) at primary gates.' },
  { id: '2.4', title: 'App Rendering', status: 'pass', desc: 'React Native map UI receives updated pathing arrays and redraws optimized route without frame drops.' },
  { id: '3.1', title: 'Predictive Modeling', status: 'pass', desc: 'Formula dynamically recalculates queue friction continuously without CPU spikes.' },
  { id: '3.2', title: 'POS Endpoints', status: 'pass', desc: 'QR unlock codes generate in < 200ms and validate successfully against SQL db.' },
  { id: '3.3', title: 'Dispatch Logic', status: 'pass', desc: 'ROS2 node successfully isolates alerts to specific concourse zones.' },
  { id: '3.4', title: 'FTS Readiness', status: 'pass', desc: 'Hardware, personnel logistics, and SQA clear for physical run.' },
  { id: '4.1', title: 'FTS Deployment', status: 'pass', desc: 'All hardware initialized perfectly in the physical FTS environment.' },
  { id: '4.2', title: 'Live Telemetry', status: 'pass', desc: 'Real-world physical tests matched the mathematical models perfectly.' },
  { id: '4.3', title: 'Failover Resilience', status: 'pass', desc: 'Network recovery seamless. Packet drop rate: P_drop = 0.004% (within 0.01% threshold).' },
  { id: '4.4', title: 'Administrative Approval', status: 'pass', desc: 'Comprehensive QAM package cleared final vetting. System certified for production deployment.' },
];

function initPhaseTracker() {
  renderPhaseTaskCards();
  renderPhaseMiniList();
  renderExecLog();
  renderVerifyResults();

  document.getElementById('phase-task-grid').addEventListener('click', (e) => {
    const action = e.target.closest('.phase-task-action');
    if (!action) return;
    cycleTaskStatus(action.dataset.taskId);
  });
}

function cycleTaskStatus(taskId) {
  const task = phaseTasks.find(t => t.id === taskId);
  if (!task) return;
  if (task.status === 'pending') {
    const depsComplete = task.deps.every(depId => {
      const dep = phaseTasks.find(t => t.id === depId);
      return dep && dep.status === 'completed';
    });
    if (!depsComplete && task.deps.length > 0) {
      alert('Blocked: Task ' + task.id + ' requires completion of ' + task.deps.join(', ') + ' first.');
      return;
    }
    task.status = 'in-progress';
  } else if (task.status === 'in-progress') {
    task.status = 'completed';
  } else {
    task.status = 'pending';
  }
  renderPhaseTaskCards();
  renderPhaseMiniList();
}

function getPhaseProgress(phase) {
  const tasks = phase ? phaseTasks.filter(t => t.phase === phase) : phaseTasks;
  const done = tasks.filter(t => t.status === 'completed').length;
  return { done, total: tasks.length, pct: tasks.length ? (done / tasks.length) * 100 : 0 };
}

function renderPhaseTaskCards() {
  const grid = document.getElementById('phase-task-grid');
  if (!grid) return;
  const tasks = activePhase ? phaseTasks.filter(t => t.phase === activePhase) : phaseTasks;
  grid.innerHTML = tasks.map(t => {
    const nextLabel = t.status === 'pending' ? 'Start \u25b6' : t.status === 'in-progress' ? 'Complete \u2713' : 'Reset \u21ba';
    const depText = t.deps.length ? '<span style="font-size:0.62rem;color:var(--text-muted);display:block;margin-top:4px">Requires: ' + t.deps.join(', ') + '</span>' : '';
    var phColors = {1:['rgba(99,102,241,0.12)','#818cf8'], 2:['rgba(34,211,238,0.12)','#22d3ee'], 3:['rgba(244,114,182,0.12)','#f472b6'], 4:['rgba(251,146,60,0.12)','#fb923c']};
    const phaseTag = '<span style="font-size:0.58rem;padding:1px 6px;border-radius:10px;background:' + (phColors[t.phase]||phColors[1])[0] + ';color:' + (phColors[t.phase]||phColors[1])[1] + '">P' + t.phase + '</span>';
    return '<div class="phase-task-card ' + t.status + '">' +
      '<div class="phase-task-top"><span class="phase-task-id">' + t.icon + ' Task ' + t.id + ' ' + phaseTag + '</span><span class="phase-task-status-dot ' + t.status + '"></span></div>' +
      '<div class="phase-task-title">' + t.title + '</div>' +
      '<div class="phase-task-desc">' + t.desc + depText + '</div>' +
      '<div class="phase-task-footer"><span class="phase-task-status-label ' + t.status + '">' + t.status.replace('-', ' ') + '</span><button class="phase-task-action" data-task-id="' + t.id + '">' + nextLabel + '</button></div>' +
    '</div>';
  }).join('');

  // Update overall progress
  const p = getPhaseProgress();
  const overallFill = document.getElementById('phase-overall-fill');
  const overallLabel = document.getElementById('phase-overall-label');
  if (overallFill) overallFill.style.width = p.pct + '%';
  if (overallLabel) overallLabel.textContent = p.done + ' / ' + p.total + ' complete';
}

function renderPhaseMiniList() {
  const list = document.getElementById('phase-task-mini-list');
  if (!list) return;
  const p1 = getPhaseProgress(1);
  const p2 = getPhaseProgress(2);
  const pAll = getPhaseProgress();

  const badge = document.getElementById('phase-progress-badge');
  const fill = document.getElementById('phase-progress-fill');
  if (badge) badge.textContent = pAll.done + ' / ' + pAll.total;
  if (fill) fill.style.width = pAll.pct + '%';

  let html = '<div style="font-size:0.68rem;font-weight:700;color:var(--text-secondary);margin-bottom:4px">Phase 1 \u2014 Edge Deployment (' + p1.done + '/' + p1.total + ')</div>';
  html += phaseTasks.filter(t => t.phase === 1).map(t => {
    const ck = t.status === 'completed' ? 'done' : t.status === 'in-progress' ? 'active' : '';
    const tk = t.status === 'completed' ? 'done' : '';
    const ci = t.status === 'completed' ? '\u2713' : t.status === 'in-progress' ? '\u25c9' : '';
    return '<div class="phase-mini-item"><span class="phase-mini-check ' + ck + '">' + ci + '</span><span class="phase-mini-title ' + tk + '">' + t.id + ' ' + t.title + '</span></div>';
  }).join('');

  var miniSections = [
    {phase: 2, label: 'Phase 2 \u2014 Wayfinding & App'},
    {phase: 3, label: 'Phase 3 \u2014 Amenities & Ops'},
    {phase: 4, label: 'Phase 4 \u2014 FTS Validation'}
  ];
  miniSections.forEach(function(sec) {
    var pp = getPhaseProgress(sec.phase);
    html += '<div style="font-size:0.68rem;font-weight:700;color:var(--text-secondary);margin:8px 0 4px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.1)">' + sec.label + ' (' + pp.done + '/' + pp.total + ')</div>';
    html += phaseTasks.filter(function(t) { return t.phase === sec.phase; }).map(function(t) {
      var ck = t.status === 'completed' ? 'done' : t.status === 'in-progress' ? 'active' : '';
      var tk = t.status === 'completed' ? 'done' : '';
      var ci = t.status === 'completed' ? '\u2713' : t.status === 'in-progress' ? '\u25c9' : '';
      return '<div class="phase-mini-item"><span class="phase-mini-check ' + ck + '">' + ci + '</span><span class="phase-mini-title ' + tk + '">' + t.id + ' ' + t.title + '</span></div>';
    }).join('');
  });

  list.innerHTML = html;
}

// Execution Log Renderer
function renderExecLog() {
  const container = document.getElementById('exec-log-list');
  if (!container) return;
  const waveNames = { 1: 'Wave 1 \u2014 Hardware & OS Configuration', 2: 'Wave 2 \u2014 SQA Compliance & Documentation', 3: 'Wave 3 \u2014 ROS2 & Ingestion Pipeline', 4: 'Wave 4 \u2014 FTS Hardware Deployment', 5: 'Wave 5 \u2014 Live Telemetry Execution', 6: 'Wave 6 \u2014 Failover & Recovery Testing', 7: 'Wave 7 \u2014 Final Administrative Vetting', 8: 'Wave 8 \u2014 P2 SQA & Documentation', 9: 'Wave 9 \u2014 FastAPI Backend Init', 10: 'Wave 10 \u2014 Dynamic A* Routing', 11: 'Wave 11 \u2014 React Native Scaffold', 12: 'Wave 12 \u2014 Predictive Queue Modeling', 13: 'Wave 13 \u2014 POS API Integration', 14: 'Wave 14 \u2014 Dispatch Control Node', 15: 'Wave 15 \u2014 FTS Coordination' };
  const waveColors = { 1: '#818cf8', 2: '#fbbf24', 3: '#34d399', 4: '#fb923c', 5: '#f472b6', 6: '#ef4444', 7: '#22d3ee', 8: '#a78bfa', 9: '#2dd4bf', 10: '#f97316', 11: '#e879f9', 12: '#fecdd3', 13: '#fde047', 14: '#a3e635', 15: '#38bdf8' };
  let html = '';
  let currentWave = 0;
  execCommits.forEach((c, i) => {
    if (c.wave !== currentWave) {
      currentWave = c.wave;
      html += '<div class="exec-wave-header" style="border-color:' + waveColors[c.wave] + '">' + waveNames[c.wave] + '</div>';
    }
    const isLast = i === execCommits.length - 1 || execCommits[i+1].wave !== c.wave;
    html += '<div class="commit-item">' +
      '<div class="commit-hash-col"><span class="commit-dot wave-' + c.wave + '"></span>' + (!isLast ? '<span class="commit-line"></span>' : '') + '</div>' +
      '<span class="commit-hash">' + c.hash + '</span>' +
      '<div class="commit-body"><div class="commit-msg">' + c.msg + '</div>' +
      '<div class="commit-meta">' + c.detail + ' ' + c.tags.map(function(t) { return '<span class="commit-tech-tag">' + t + '</span>'; }).join('') + '</div></div></div>';
  });
  container.innerHTML = html;
}

// Verification Results Renderer
function renderVerifyResults() {
  const container = document.getElementById('verify-results-list');
  if (!container) return;
  container.innerHTML = verifyResults.map(function(v) {
    var icon = v.status === 'pass' ? '\u2713' : v.status === 'pending' ? '\u23f3' : '\u2717';
    return '<div class="verify-item">' +
      '<span class="verify-status-icon ' + v.status + '">' + icon + '</span>' +
      '<div class="verify-body"><div class="verify-title">' + v.id + ' \u2014 ' + v.title + '</div>' +
      '<div class="verify-desc">' + v.desc + '</div></div>' +
      '<span class="verify-tag ' + v.status + '">' + v.status.toUpperCase() + '</span></div>';
  }).join('');
}

// ═══════════════════ LIVE UPDATES ═══════════════════
function startLiveUpdates() {
  // ── MAIN TELEMETRY TICK (every 3s) ──
  setInterval(function() {
    const proto = window.ACTIVE_PROTOCOL || '';
    const isEmergency = proto.includes('Emergency');
    const isExit = proto.includes('Exit');

    // ── 1. PHYSICS: Update all zone telemetry ──
    ZONES.forEach(function(z) { 
      if (z.id !== 'parking-b') {
        // Realistic crowd drift: Normal mode has tiny organic fluctuation
        let flow;
        if (isEmergency) {
          flow = -Math.round(z.crowd * rand(0.15, 0.35)); // 15-35% drain per tick
        } else if (isExit) {
          flow = -Math.round(z.crowd * rand(0.05, 0.12)); // 5-12% drain per tick
        } else {
          // Normal: gentle organic drift ±0.5% of current crowd
          flow = Math.round(z.crowd * rand(-0.005, 0.005)) + randInt(-15, 15);
        }
        
        z.crowd = Math.max(0, Math.min(z.capacity, z.crowd + flow));
        
        // Thermal: body heat correlates with density
        const targetTemp = 18.0 + (z.crowd / z.capacity) * 16; // 18°-34° range
        z.temp += (targetTemp - z.temp) * 0.08 + rand(-0.1, 0.1);
        z.temp = Math.max(18.0, Math.min(36.0, z.temp));
        
        // LiDAR: signal quality correlates with crowd density  
        const targetLidar = Math.min(100, (z.crowd / z.capacity) * 100 + 5);
        z.lidar += (targetLidar - z.lidar) * 0.1 + rand(-0.5, 0.5);
        z.lidar = Math.max(0, Math.min(100, z.lidar));
      }
      
      // Store history for line graphs
      if (!window.ZONE_HISTORY) window.ZONE_HISTORY = {};
      if (!window.ZONE_HISTORY[z.id]) {
         window.ZONE_HISTORY[z.id] = {
           crowd: Array(29).fill(0).map(() => z.crowd + randInt(-50, 50)),
           thermal: Array(29).fill(0).map(() => z.temp + rand(-0.5, 0.5)),
           lidar: Array(29).fill(0).map(() => z.lidar + rand(-1, 1))
         };
      }
      window.ZONE_HISTORY[z.id].crowd.push(z.crowd);
      window.ZONE_HISTORY[z.id].thermal.push(z.temp);
      window.ZONE_HISTORY[z.id].lidar.push(z.lidar);
      if (window.ZONE_HISTORY[z.id].crowd.length > 30) {
         window.ZONE_HISTORY[z.id].crowd.shift();
         window.ZONE_HISTORY[z.id].thermal.shift();
         window.ZONE_HISTORY[z.id].lidar.shift();
      }
    });

    // ── 2. DERIVED KPIs (single source of truth) ──
    const totalCrowd = ZONES.filter(z => z.id !== 'parking-b').reduce((s, z) => s + z.crowd, 0);
    const maxCapacity = ZONES.filter(z => z.id !== 'parking-b').reduce((s, z) => s + z.capacity, 0);
    const occupancyPct = totalCrowd / maxCapacity;
    
    // Update all KPI displays
    document.getElementById('kpi-crowd-val').textContent = totalCrowd.toLocaleString();
    document.getElementById('total-occupancy').textContent = totalCrowd.toLocaleString();
    
    const wait = totalCrowd === 0 ? '0.0' : (occupancyPct * 8 + rand(-0.2, 0.2)).toFixed(1);
    document.getElementById('kpi-wait-val').innerHTML = wait + '<small>min</small>';
    
    let throughput = Math.round(totalCrowd * 0.03 + rand(-20, 20)); // ~3% of crowd per minute
    if (isEmergency) throughput = Math.min(totalCrowd, Math.round(totalCrowd * 0.2 + randInt(-100, 100)));
    else if (isExit) throughput = Math.min(totalCrowd, Math.round(totalCrowd * 0.1 + randInt(-50, 50)));
    if (totalCrowd === 0) throughput = 0;
    document.getElementById('kpi-throughput-val').innerHTML = throughput.toLocaleString() + '<small>/min</small>';
    
    // ── 3. STAFF REBALANCE (sync zoneStaff to live conditions) ──
    ZONES.filter(z => z.id !== 'parking-b').forEach(z => {
      const density = z.crowd / z.capacity;
      if (density < 0.05) {
        // Zone nearly empty — withdraw all staff gradually
        Object.keys(zoneStaff[z.id]).forEach(k => {
          if (zoneStaff[z.id][k] > 0 && Math.random() > 0.3) zoneStaff[z.id][k] -= 1;
        });
      } else if (density > 0.85) {
        // High density — deploy more security and crowd ctrl
        if (zoneStaff[z.id].security < 15) zoneStaff[z.id].security += (Math.random() > 0.5 ? 1 : 0);
        if (zoneStaff[z.id].crowd < 12) zoneStaff[z.id].crowd += (Math.random() > 0.5 ? 1 : 0);
      }
      // Emergency: surge deploy
      if (isEmergency && density > 0.1) {
        if (zoneStaff[z.id].security < 20) zoneStaff[z.id].security += 1;
        if (zoneStaff[z.id].medical < 10) zoneStaff[z.id].medical += 1;
      }
    });
    
    // ── 4. CROWD FLOW HISTORY (dashboard chart) ──
    crowdFlowData.push(totalCrowd);
    if (crowdFlowData.length > 60) crowdFlowData.shift();
    
    // ── 5. RENDER ALL ACTIVE VIEWS (always sync, regardless of active tab) ──
    renderCrowdFlowChart();
    renderSmartSuggestions();
    updateSurgePrediction();
    renderStaffDonut();
    renderAmenities();
    renderCrowdHotspots();
    renderManpowerGrid();
    
    // Analytics line chart only when visible (expensive)
    if (document.getElementById('page-analytics').classList.contains('active')) {
      renderZoneLineChart();
    }
  }, 3000);
  
  // ── ANIMATION TICK (every 50ms) — canvas animations only ──
  setInterval(function() { 
    if (document.getElementById('page-dashboard').classList.contains('active')) renderMinimap(); 
    if (document.getElementById('page-dispatch').classList.contains('active')) renderDispatchMap(); 
  }, 50);
  // Venue map updates at a slower rate (every 2s) since it's full-page
  setInterval(function() {
    if (document.getElementById('page-venue-map').classList.contains('active')) renderFullVenueMap();
  }, 2000);

  // ── ALERT POLLING (every 45s) ──
  setInterval(pollRealTimeAlerts, 45000);
}

// ═══════════════════ AUDIT LOGS & PROTOCOLS ═══════════════════
function initAuditLogs() {
  const modal = document.getElementById('modal-audit');
  const closeBtn = document.getElementById('modal-audit-close');
  const btn = document.getElementById('btn-view-audit');
  if(!modal || !btn) return;
  
  btn.addEventListener('click', () => {
    document.getElementById('profile-dropdown').classList.remove('show');
    generateAuditData();
    modal.classList.remove('hidden');
  });
  
  closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
}

function generateAuditData() {
  const tbody = document.getElementById('audit-table-body');
  if(!tbody) return;
  const actions = ['Normal', 'Diversion Triggered', 'Staff Dispatched', 'Queue Threshold', 'High Friction'];
  let html = '';
  // Generate 20 mock logs
  let t = Date.now();
  for(let i=0; i<20; i++) {
    t -= randInt(30000, 300000);
    const d = new Date(t);
    const timeStr = d.toLocaleTimeString('en-US', { hour12: false });
    const z = ZONES[randInt(0, ZONES.length)].name;
    const crowd = randInt(1000, 8000).toLocaleString();
    const staff = ['SEC', 'MED', 'CRW', 'CLN'][randInt(0,4)] + '-' + randInt(10,99);
    const action = actions[randInt(0, actions.length)];
    html += `<tr><td>${timeStr}</td><td>${z}</td><td><strong>${crowd}</strong></td><td>${window.ZONE_STAFF_MAP?.[z]?.[0] || staff}</td><td>${action}</td></tr>`;
  }
  tbody.innerHTML = html;
}

function updateProtocolSOP(text) {
  const container = document.getElementById('protocol-sop-container');
  const gate = document.getElementById('sop-gate');
  const ai = document.getElementById('sop-ai');
  const staff = document.getElementById('sop-staff');
  if(!container || !gate || !ai || !staff) return;

  container.style.display = 'block';

  if(text.includes('Normal')) {
    gate.innerHTML = '85% Smart Turnstiles locked INBOUND.';
    ai.innerHTML = 'Target wait <4m. PCA predicts inward latencies.';
    staff.innerHTML = 'Base mapping (1 per 1000). Automated micro-deployments.';
  } else if(text.includes('Exit')) {
    gate.innerHTML = '100% perimeter set to OUTFLOW. Inner doors fail-open.';
    ai.innerHTML = 'Ignores interior. Scans outer concourses for bottlenecks.';
    staff.innerHTML = '<span style="color:var(--accent-warning);font-weight:700;">1.5x Multiplier.</span> Shift security force to structural perimeter.';
  } else if(text.includes('Emergency')) {
    gate.innerHTML = '<span style="color:var(--accent-danger);font-weight:700;">FAIL-OPEN.</span> Zero hardware friction. Turnstiles dropped.';
    ai.innerHTML = '<span style="color:var(--accent-danger);font-weight:700;">ISOLATES SECTOR.</span> Flashes EVACUATE on all digital signage.';
    staff.innerHTML = '<span style="color:var(--accent-danger);font-weight:700;">3.0x Multiplier.</span> BOH enlisted. Triage forced strictly to hotspots.';
  }
}

function initProtocols() {
  const btns = document.querySelectorAll('.btn--protocol');
  
  // Set initial display
  updateProtocolSOP('Normal Entry');
  window.ACTIVE_PROTOCOL = 'Normal Entry';

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const text = btn.textContent.trim();
      window.ACTIVE_PROTOCOL = text;
      
      updateProtocolSOP(text);
      renderSmartSuggestions();
      
      const dFormat = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute:'2-digit' });
      activeAlertsList.unshift({ type: 'info', icon: '⚙️', title: 'Protocol Changed', desc: `${text} is now active.`, time: dFormat });
      if(activeAlertsList.length > 5) activeAlertsList.pop();
      renderAlerts();
    });
  });
}

