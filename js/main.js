/* ══════════════════════════════════════
   PORTFOLIO — main.js
══════════════════════════════════════ */

const API = (location.protocol === 'file:' || location.port !== '3000')
  ? 'http://localhost:3000/api'
  : '/api';

/* ── Helpers ── */
const $  = id  => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

/* ══════════════════════════════════════
   DARK / LIGHT MODE  (auto IST + manual)
   Dark  : 6:00 PM – 6:00 AM  IST
   Light : 6:00 AM – 6:00 PM  IST
   Manual click overrides until next
   scheduled switch time.
══════════════════════════════════════ */

let _lastScheduled = null;   // tracks last auto-applied theme

/* Returns current hour in IST (UTC +5:30) */
function getISTHour() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.getUTCHours();
}

/* Dark from 18:00 to 05:59 IST, Light from 06:00 to 17:59 IST */
function scheduledTheme() {
  const h = getISTHour();
  return (h >= 18 || h < 6) ? 'dark' : 'light';
}

function applyTheme(theme) {
  document.body.classList.toggle('light', theme === 'light');
  localStorage.setItem('theme', theme);
  const icon = $('themeIcon');
  if (icon) icon.className = theme === 'light' ? 'fas fa-sun' : 'fas fa-moon';
}

/* Every 60s — if scheduled theme changed, auto-switch & clear manual override */
function checkAutoSwitch() {
  const sched = scheduledTheme();
  if (sched !== _lastScheduled) {
    _lastScheduled = sched;
    localStorage.removeItem('manualOverride');
    applyTheme(sched);
  }
}

/* Init on page load */
(function initTheme() {
  const sched    = scheduledTheme();
  _lastScheduled = sched;

  const manual   = localStorage.getItem('manualOverride');
  const saved    = localStorage.getItem('theme');
  const theme    = (manual && saved) ? saved : sched;

  applyTheme(theme);
  setInterval(checkAutoSwitch, 60 * 1000);
})();

/* Manual toggle button */
$('themeToggle').addEventListener('click', () => {
  const newTheme = document.body.classList.contains('light') ? 'dark' : 'light';
  localStorage.setItem('manualOverride', 'true');
  applyTheme(newTheme);
});

function showToast(msg, type = 'success') {
  const toast = $('toast');
  toast.querySelector('.toast-msg').textContent = msg;
  toast.className = `toast ${type}`;
  toast.querySelector('.toast-icon').className =
    `toast-icon fas ${type === 'success' ? 'fa-check-circle' : 'fa-times-circle'}`;
  toast.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.add('hidden'), 4000);
}

/* ══════════════════════════════════════
   AUTH STATE
══════════════════════════════════════ */
function getToken()  { return localStorage.getItem('portfolio_token'); }
function getUser()   { try { return JSON.parse(localStorage.getItem('portfolio_user')); } catch { return null; } }
function isAdminUser() { return getUser()?.role === 'admin'; }

function setAuth(token, user) {
  localStorage.setItem('portfolio_token', token);
  localStorage.setItem('portfolio_user', JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem('portfolio_token');
  localStorage.removeItem('portfolio_user');
}

function authHeader() {
  const token = getToken();
  return token
    ? { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

/* ══════════════════════════════════════
   AUTH UI
══════════════════════════════════════ */
function updateAuthUI() {
  const user    = getUser();
  const navAuth = $('navAuth');

  if (user) {
    navAuth.innerHTML = `
      <div class="nav-user-chip">
        <i class="fas fa-user-circle"></i>
        <span>${user.name}</span>
        <span class="nav-role-badge ${user.role}">${user.role}</span>
      </div>
      <button class="btn btn-sm btn-outline" id="logoutBtn">
        <i class="fas fa-sign-out-alt"></i> Logout
      </button>`;
    $('logoutBtn').addEventListener('click', handleLogout);
  } else {
    navAuth.innerHTML = `
      <button class="btn btn-sm btn-primary" id="openAuthModal">
        <i class="fas fa-lock"></i> Login
      </button>`;
    $('openAuthModal').addEventListener('click', openAuthModal);
  }

  /* show/hide admin controls */
  const admin = isAdminUser();
  $('addProjectWrap').classList.toggle('hidden', !admin);
  $('editCvBtn').classList.toggle('hidden', !admin);

  /* profile image — admin click-to-change */
  const wrapper = $('profileImageWrapper');
  wrapper.classList.toggle('admin-mode', admin);
  $('profileUploadHint').classList.toggle('hidden', !admin);

  renderProjects(allProjects);   // re-render cards with/without delete buttons
  if (typeof renderCertificates  === 'function') renderCertificates(allCertificates);
  if (typeof renderExperiences   === 'function') renderExperiences(allExperiences);
  if (typeof renderTestimonials  === 'function') renderTestimonials(allTestimonials);
  if (typeof initAdminSections   === 'function') initAdminSections();
}

function handleLogout() {
  clearAuth();
  updateAuthUI();
  showToast('Logged out.', 'success');
}

/* ══════════════════════════════════════
   AUTH MODAL
══════════════════════════════════════ */
function openAuthModal() {
  $('authModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
const ALL_AUTH_VIEWS = ['userLoginForm','userRegisterForm','adminLoginForm','userResetForm','adminResetForm'];

function showAuthView(id) {
  ALL_AUTH_VIEWS.forEach(v => $(v).classList.toggle('hidden', v !== id));
}

function closeAuthModal() {
  $('authModal').classList.add('hidden');
  document.body.style.overflow = '';
  ['ulError','urError','alError','urResetError','arResetError'].forEach(id => { $(id).textContent = ''; });
}

$('closeAuthModal').addEventListener('click', closeAuthModal);
$('authModal').addEventListener('click', e => { if (e.target === $('authModal')) closeAuthModal(); });

/* Tabs */
$$('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    $$('.auth-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    showAuthView(`${tab.dataset.tab}Form`);
    ['ulError','urError','alError','urResetError','arResetError'].forEach(id => { $(id).textContent = ''; });
  });
});

/* ── Forgot Password — User ── */
$('userForgotBtn').addEventListener('click', () => showAuthView('userResetForm'));
$('userBackBtn').addEventListener('click',   () => showAuthView('userLoginForm'));

$('urResetBtn').addEventListener('click', async () => {
  const email      = $('urEmail2').value.trim();
  const newPw      = $('urNewPw').value;
  const confirmPw  = $('urConfirmPw').value;
  const errEl      = $('urResetError');
  errEl.textContent = '';

  if (!email)          { errEl.textContent = 'Email is required.'; return; }
  if (newPw.length < 8){ errEl.textContent = 'Password must be at least 8 characters.'; return; }
  if (newPw !== confirmPw){ errEl.textContent = 'Passwords do not match.'; return; }

  const btn = $('urResetBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>Saving…</span> <i class="fas fa-spinner fa-spin"></i>';

  try {
    const res  = await fetch(`${API}/user/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, newPassword: newPw }),
    });
    const data = await res.json();
    if (data.success) {
      showAuthView('userLoginForm');
      ['urEmail2','urNewPw','urConfirmPw'].forEach(id => { $(id).value = ''; });
      showToast('Password reset! Please log in.', 'success');
    } else {
      errEl.textContent = data.message || 'Reset failed.';
    }
  } catch {
    errEl.textContent = 'Cannot reach server.';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Save New Password</span> <i class="fas fa-save"></i>';
  }
});

/* ── Forgot Password — Admin ── */
$('adminForgotBtn').addEventListener('click', () => {
  // Reset to step 1 each time
  $('arStep1').classList.remove('hidden');
  $('arStep2').classList.add('hidden');
  ['arEmail','arOtp','arNewPw','arConfirmPw'].forEach(id => { $(id).value = ''; });
  ['arOtpError','arResetError'].forEach(id => { $(id).textContent = ''; });
  showAuthView('adminResetForm');
});

$('adminBackBtn').addEventListener('click', () => showAuthView('adminLoginForm'));

/* Send OTP */
$('arSendOtpBtn').addEventListener('click', async () => {
  const email = $('arEmail').value.trim();
  const errEl = $('arOtpError');
  errEl.textContent = '';

  if (!email) { errEl.textContent = 'Email is required.'; return; }

  const btn = $('arSendOtpBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>Sending…</span> <i class="fas fa-spinner fa-spin"></i>';

  try {
    const res  = await fetch(`${API}/admin/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (data.success) {
      $('arStep1').classList.add('hidden');
      $('arStep2').classList.remove('hidden');
      showToast('OTP sent! Check your inbox.', 'success');
    } else {
      errEl.textContent = data.message || 'Failed to send OTP.';
    }
  } catch {
    errEl.textContent = 'Cannot reach server.';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Send OTP</span> <i class="fas fa-paper-plane"></i>';
  }
});

/* Verify OTP + Reset Password */
$('arResetBtn').addEventListener('click', async () => {
  const email     = $('arEmail').value.trim();
  const otp       = $('arOtp').value.trim();
  const newPw     = $('arNewPw').value;
  const confirmPw = $('arConfirmPw').value;
  const errEl     = $('arResetError');
  errEl.textContent = '';

  if (!otp)                { errEl.textContent = 'Please enter the OTP.'; return; }
  if (newPw.length < 8)    { errEl.textContent = 'Password must be at least 8 characters.'; return; }
  if (newPw !== confirmPw) { errEl.textContent = 'Passwords do not match.'; return; }

  const btn = $('arResetBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>Saving…</span> <i class="fas fa-spinner fa-spin"></i>';

  try {
    const res  = await fetch(`${API}/admin/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp, newPassword: newPw, confirmPassword: confirmPw }),
    });
    const data = await res.json();
    if (data.success) {
      showAuthView('adminLoginForm');
      ['arEmail','arOtp','arNewPw','arConfirmPw'].forEach(id => { $(id).value = ''; });
      showToast('Admin password reset! Please log in.', 'success');
    } else {
      errEl.textContent = data.message || 'Reset failed.';
    }
  } catch {
    errEl.textContent = 'Cannot reach server.';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Save New Password</span> <i class="fas fa-save"></i>';
  }
});

/* Password toggle */
$$('.pw-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = $(btn.dataset.target);
    const isText = input.type === 'text';
    input.type = isText ? 'password' : 'text';
    btn.querySelector('i').className = `fas fa-eye${isText ? '' : '-slash'}`;
  });
});

/* User Login */
$('userLoginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('ulError').textContent = '';

  const email    = $('ulEmail').value.trim();
  const password = $('ulPassword').value;

  if (!email.toLowerCase().endsWith('@gmail.com')) {
    $('ulError').textContent = 'Only Gmail addresses (@gmail.com) are allowed.'; return;
  }
  if (password.length < 8) {
    $('ulError').textContent = 'Password must be at least 8 characters.'; return;
  }

  const btn = $('ulBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>Logging in…</span> <i class="fas fa-spinner fa-spin"></i>';

  try {
    const res  = await fetch(`${API}/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (data.success) {
      setAuth(data.token, data.user);
      closeAuthModal();
      e.target.reset();
      updateAuthUI();
      showToast(`Welcome back, ${data.user.name}!`, 'success');
    } else {
      $('ulError').textContent = data.message || 'Login failed.';
    }
  } catch {
    $('ulError').textContent = 'Cannot reach server.';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Login</span> <i class="fas fa-sign-in-alt"></i>';
  }
});

/* User Register */
$('userRegisterForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('urError').textContent = '';

  const name     = $('urName').value.trim();
  const email    = $('urEmail').value.trim();
  const password = $('urPassword').value;

  if (!name) {
    $('urError').textContent = 'Name is required.'; return;
  }
  if (!email.toLowerCase().endsWith('@gmail.com')) {
    $('urError').textContent = 'Only Gmail addresses (@gmail.com) are allowed.'; return;
  }
  if (password.length < 8) {
    $('urError').textContent = 'Password must be at least 8 characters.'; return;
  }

  const btn = $('urBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>Creating…</span> <i class="fas fa-spinner fa-spin"></i>';

  try {
    const res  = await fetch(`${API}/user/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (data.success) {
      setAuth(data.token, data.user);
      closeAuthModal();
      e.target.reset();
      updateAuthUI();
      showToast(`Welcome, ${data.user.name}!`, 'success');
    } else {
      $('urError').textContent = data.message || 'Registration failed.';
    }
  } catch {
    $('urError').textContent = 'Cannot reach server.';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Create Account</span> <i class="fas fa-user-plus"></i>';
  }
});

/* Admin Login */
$('adminLoginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('alError').textContent = '';
  const btn = $('alBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>Authenticating…</span> <i class="fas fa-spinner fa-spin"></i>';

  try {
    const res  = await fetch(`${API}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: $('alEmail').value.trim(), password: $('alPassword').value.trim() }),
    });
    const data = await res.json();
    if (data.success) {
      setAuth(data.token, data.user);
      closeAuthModal();
      e.target.reset();
      updateAuthUI();
      showToast('Admin access granted.', 'success');
    } else {
      $('alError').textContent = data.message || 'Authentication failed.';
    }
  } catch {
    $('alError').textContent = 'Cannot reach server.';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Admin Login</span> <i class="fas fa-shield-alt"></i>';
  }
});

/* ══════════════════════════════════════
   NAVBAR — scroll + active link
══════════════════════════════════════ */
const navbar   = $('navbar');
const sections = $$('section[id]');
const navLinks = $$('#navLinks a');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 10);
  let current = '';
  sections.forEach(sec => {
    if (window.scrollY >= sec.offsetTop - 120) current = sec.id;
  });
  navLinks.forEach(a =>
    a.classList.toggle('active', a.getAttribute('href') === `#${current}`)
  );
});

/* ══════════════════════════════════════
   MOBILE HAMBURGER
══════════════════════════════════════ */
const hamburger = $('hamburger');
const navMenu   = $('navLinks');

hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  navMenu.classList.toggle('open');
});
navMenu.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    navMenu.classList.remove('open');
  });
});

/* ══════════════════════════════════════
   SCROLL REVEAL
══════════════════════════════════════ */
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.15 });

$$('.reveal').forEach(el => observer.observe(el));

/* ══════════════════════════════════════
   TYPING ANIMATION
══════════════════════════════════════ */
const phrases = [
  'beautiful UIs.',
  'scalable backends.',
  'full-stack apps.',
  'great user experiences.',
];
let pIdx = 0, cIdx = 0, deleting = false;
const typedEl = $('typedText');

function type() {
  const phrase = phrases[pIdx];
  typedEl.textContent = deleting ? phrase.slice(0, cIdx--) : phrase.slice(0, cIdx++);
  let delay = deleting ? 60 : 100;
  if (!deleting && cIdx === phrase.length + 1) { delay = 1800; deleting = true; }
  if (deleting && cIdx === 0) { deleting = false; pIdx = (pIdx + 1) % phrases.length; delay = 400; }
  setTimeout(type, delay);
}
type();

/* ══════════════════════════════════════
   STAT COUNTERS
══════════════════════════════════════ */
const statObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, target = +el.dataset.target;
    let current = 0;
    const step = Math.ceil(target / 40);
    const tick = setInterval(() => {
      current += step;
      if (current >= target) { el.textContent = target; clearInterval(tick); }
      else el.textContent = current;
    }, 40);
    statObserver.unobserve(el);
  });
}, { threshold: 0.5 });
$$('.stat-number').forEach(el => statObserver.observe(el));

/* ══════════════════════════════════════
   FOOTER YEAR
══════════════════════════════════════ */
$('year').textContent = new Date().getFullYear();

/* ══════════════════════════════════════
   CV — load & update
══════════════════════════════════════ */
/* Set download button to fresh URL (cache-busted) */
function refreshCvDownloadBtn() {
  $('downloadCvBtn').href = `${API}/cv/download?t=${Date.now()}`;
  $('downloadCvBtn').setAttribute('download', 'Tanisha_Chordia_CV.pdf');
}

/* On page load — check if a CV exists on server and wire button */
async function loadCvUrl() {
  try {
    const res  = await fetch(`${API}/settings/cv/exists`);
    const data = await res.json();
    if (data.success && data.exists) refreshCvDownloadBtn();
  } catch { /* server offline */ }
}

/* Update CV — click button → open file picker → upload → download button refreshes */
$('editCvBtn').addEventListener('click', () => $('cvFileInput').click());

$('cvFileInput').addEventListener('change', async () => {
  const file = $('cvFileInput').files[0];
  if (!file) return;

  const btn = $('editCvBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading…';

  const formData = new FormData();
  formData.append('cv', file);

  try {
    const res  = await fetch(`${API}/settings/cv/upload`, {
      method:  'POST',
      headers: { 'Authorization': `Bearer ${getToken()}` },
      body:    formData,
    });
    const data = await res.json();
    if (data.success) {
      refreshCvDownloadBtn();
      showToast('CV updated! Download button is ready.', 'success');
    } else {
      showToast(data.message || 'Upload failed.', 'error');
    }
  } catch {
    showToast('Cannot reach server.', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-upload"></i> Update CV';
    $('cvFileInput').value = '';
  }
});

/* ══════════════════════════════════════
   PROJECTS — fetch & render
══════════════════════════════════════ */
let allProjects  = [];
let activeFilter = 'all';

function categoryEmoji(cat) {
  const map = { web: '🎨', backend: '⚙️', fullstack: '🚀', mobile: '📱', other: '💡' };
  return map[cat] || '💡';
}

function buildCard(p) {
  const tags    = (p.tags || []).map(t => `<span class="card-tag">${t}</span>`).join('');
  const ghBtn   = p.githubUrl
    ? `<a href="${p.githubUrl}" target="_blank" rel="noopener" class="card-link"><i class="fab fa-github"></i> GitHub</a>` : '';
  const liveBtn = p.liveUrl
    ? `<a href="${p.liveUrl}" target="_blank" rel="noopener" class="card-link"><i class="fas fa-external-link-alt"></i> Live</a>` : '';
  const imgContent = p.imageUrl
    ? `<img src="${p.imageUrl}" alt="${p.title}" loading="lazy" />`
    : `<div class="card-img-placeholder">${categoryEmoji(p.category)}</div>`;
  const adminBtns = isAdminUser() ? `
    <button class="card-edit-btn"   title="Edit project"><i class="fas fa-pen"></i></button>
    <button class="card-delete-btn" title="Delete project"><i class="fas fa-trash-alt"></i></button>` : '';

  const card = document.createElement('div');
  card.className        = 'project-card reveal';
  card.dataset.id       = p._id;
  card.dataset.category = p.category || 'other';
  card.innerHTML = `
    <div class="card-img">
      ${imgContent}
      <span class="card-category-badge">${p.category || 'other'}</span>
      <div class="card-admin-btns">${adminBtns}</div>
    </div>
    <div class="card-body">
      <h3>${p.title}</h3>
      <p>${p.description}</p>
      <div class="card-tags">${tags}</div>
      <div class="card-links">${ghBtn}${liveBtn}</div>
    </div>`;

  if (isAdminUser()) {
    card.querySelector('.card-edit-btn').addEventListener('click',   () => openEditModal(p));
    card.querySelector('.card-delete-btn').addEventListener('click', () => deleteProject(p._id, card));
  }
  observer.observe(card);
  return card;
}

async function deleteProject(id, cardEl) {
  if (!confirm('Delete this project?')) return;

  try {
    const res  = await fetch(`${API}/projects/${id}`, {
      method: 'DELETE',
      headers: authHeader(),
    });
    const data = await res.json();
    if (data.success) {
      allProjects = allProjects.filter(p => p._id !== id);
      cardEl.style.transition = 'opacity 0.3s, transform 0.3s';
      cardEl.style.opacity    = '0';
      cardEl.style.transform  = 'scale(0.95)';
      setTimeout(() => cardEl.remove(), 300);
      showToast('Project deleted.', 'success');
    } else {
      showToast(data.message || 'Delete failed.', 'error');
      if (res.status === 401 || res.status === 403) showToast('Please log in as admin.', 'error');
    }
  } catch {
    showToast('Cannot reach server.', 'error');
  }
}

/* ══════════════════════════════════════
   EDIT PROJECT MODAL
══════════════════════════════════════ */
function openEditModal(p) {
  $('eProjId').value    = p._id;
  $('eTitle').value     = p.title        || '';
  $('eDesc').value      = p.description  || '';
  $('eGithub').value    = p.githubUrl    || '';
  $('eLive').value      = p.liveUrl      || '';
  $('eTags').value      = (p.tags || []).join(', ');
  $('eImage').value     = p.imageUrl     || '';
  $('eCategory').value  = p.category     || 'other';
  $('editProjectModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeEditModal() {
  $('editProjectModal').classList.add('hidden');
  document.body.style.overflow = '';
}

$('closeEditModal').addEventListener('click',  closeEditModal);
$('cancelEditModal').addEventListener('click', closeEditModal);
$('editProjectModal').addEventListener('click', e => { if (e.target === $('editProjectModal')) closeEditModal(); });

$('editProjectForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('eProjId').value;
  const body = {
    title:       $('eTitle').value.trim(),
    description: $('eDesc').value.trim(),
    githubUrl:   $('eGithub').value.trim(),
    liveUrl:     $('eLive').value.trim(),
    imageUrl:    $('eImage').value.trim(),
    category:    $('eCategory').value,
    tags:        $('eTags').value.split(',').map(t => t.trim()).filter(Boolean),
  };

  const submitBtn = $('editProjectForm').querySelector('[type="submit"]');
  submitBtn.disabled = true;

  try {
    const res  = await fetch(`${API}/projects/${id}`, {
      method:  'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    });
    const data = await res.json();
    if (data.success) {
      // update local array and re-render
      allProjects = allProjects.map(p => p._id === id ? data.project : p);
      renderProjects(allProjects);
      closeEditModal();
      showToast('Project updated!', 'success');
    } else {
      showToast(data.message || 'Update failed.', 'error');
    }
  } catch {
    showToast('Cannot reach server.', 'error');
  } finally {
    submitBtn.disabled = false;
  }
});

function renderProjects(projects) {
  const grid  = $('projectsGrid');
  const empty = $('projectsEmpty');
  grid.querySelectorAll('.project-card').forEach(c => c.remove());

  const filtered = activeFilter === 'all'
    ? projects
    : projects.filter(p => p.category === activeFilter);

  if (filtered.length === 0) {
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    filtered.forEach(p => grid.appendChild(buildCard(p)));
  }
}

async function fetchProjects() {
  try {
    const res  = await fetch(`${API}/projects`);
    const data = await res.json();
    if (data.success) allProjects = data.projects;
  } catch {
    allProjects = [
      { _id: '1', title: 'Demo Project', category: 'fullstack',
        description: 'Start the backend server to load real projects.',
        tags: ['Node.js', 'Express'], githubUrl: '', liveUrl: '' },
      { _id: '2', title: 'Portfolio Website', category: 'web',
        description: 'This portfolio — built with HTML, CSS, and JavaScript.',
        tags: ['HTML', 'CSS', 'JavaScript'], githubUrl: '', liveUrl: '' }
    ];
  } finally {
    $('projectsLoading').classList.add('hidden');
    renderProjects(allProjects);
  }
}

/* Filter tabs */
$$('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    renderProjects(allProjects);
  });
});

/* ══════════════════════════════════════
   ADD PROJECT MODAL
══════════════════════════════════════ */
$('openAddModal').addEventListener('click', () => {
  $('addProjectModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
});
function closeAddModal() {
  $('addProjectModal').classList.add('hidden');
  document.body.style.overflow = '';
}
$('closeModal').addEventListener('click',  closeAddModal);
$('cancelModal').addEventListener('click', closeAddModal);
$('addProjectModal').addEventListener('click', e => {
  if (e.target === $('addProjectModal')) closeAddModal();
});

$('addProjectForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = e.target.querySelector('[type=submit]');
  btn.disabled = true;
  btn.innerHTML = '<span>Adding…</span> <i class="fas fa-spinner fa-spin"></i>';

  try {
    const res  = await fetch(`${API}/projects`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({
        title:       $('pTitle').value.trim(),
        description: $('pDesc').value.trim(),
        category:    $('pCategory').value,
        githubUrl:   $('pGithub').value.trim(),
        liveUrl:     $('pLive').value.trim(),
        imageUrl:    $('pImage').value.trim(),
        tags:        $('pTags').value.split(',').map(t => t.trim()).filter(Boolean),
      }),
    });
    const data = await res.json();
    if (data.success) {
      allProjects.unshift(data.project);
      renderProjects(allProjects);
      closeAddModal();
      e.target.reset();
      showToast('Project added!', 'success');
    } else {
      showToast(data.message || 'Failed to add project.', 'error');
    }
  } catch {
    showToast('Cannot reach server.', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Add Project</span> <i class="fas fa-plus"></i>';
  }
});

/* ══════════════════════════════════════
   CONTACT FORM
══════════════════════════════════════ */
$('contactForm').addEventListener('submit', async e => {
  e.preventDefault();
  ['nameError','emailError','messageError'].forEach(id => { $(id).textContent = ''; });

  const name    = $('name').value.trim();
  const email   = $('email').value.trim();
  const message = $('message').value.trim();
  let valid = true;

  if (!name)    { $('nameError').textContent    = 'Name is required.';    valid = false; }
  if (!email)   { $('emailError').textContent   = 'Email is required.';   valid = false; }
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    $('emailError').textContent = 'Enter a valid email.'; valid = false;
  }
  if (!message) { $('messageError').textContent = 'Message is required.'; valid = false; }
  if (!valid) return;

  const btn = $('submitBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>Sending…</span> <i class="fas fa-spinner fa-spin"></i>';

  try {
    const res  = await fetch(`${API}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, subject: $('subject').value.trim(), message }),
    });
    const data = await res.json();
    if (data.success) { showToast(data.message, 'success'); e.target.reset(); }
    else showToast(data.message || 'Failed to send.', 'error');
  } catch {
    showToast('Cannot reach server. Please email directly.', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Send Message</span> <i class="fas fa-paper-plane"></i>';
  }
});

/* ══════════════════════════════════════
   PROFILE IMAGE
══════════════════════════════════════ */
function loadProfileImage() {
  const img         = $('profileImg');
  const placeholder = $('profilePlaceholder');
  const ts          = Date.now();                // bust cache on every load
  const testImg     = new Image();
  testImg.onload = () => {
    img.src = `${API}/settings/profile-image?t=${ts}`;
    img.style.display = 'block';
    placeholder.style.display = 'none';
  };
  testImg.onerror = () => {
    img.style.display = 'none';
    placeholder.style.display = '';
  };
  testImg.src = `${API}/settings/profile-image?t=${ts}`;
}

/* Clicking anywhere on the wrapper (admin only) triggers file picker */
$('profileImageWrapper').addEventListener('click', () => {
  if (!isAdminUser()) return;
  $('profileImageInput').click();
});

$('profileImageInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('image', file);

  try {
    showToast('Uploading photo…', 'info');
    const res  = await fetch(`${API}/settings/profile-image`, {
      method:  'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body:    formData,
    });
    const data = await res.json();
    if (data.success) {
      loadProfileImage();
      showToast('Profile photo updated!', 'success');
    } else {
      showToast(data.message || 'Upload failed.', 'error');
    }
  } catch {
    showToast('Cannot reach server.', 'error');
  }

  // reset so same file can be re-selected if needed
  e.target.value = '';
});

/* ══════════════════════════════════════
   SCROLL PROGRESS BAR
══════════════════════════════════════ */
window.addEventListener('scroll', () => {
  const bar = $('scrollProgress');
  if (!bar) return;
  const scrolled = window.scrollY;
  const total    = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.width = total > 0 ? (scrolled / total * 100) + '%' : '0%';
});

/* ══════════════════════════════════════
   CERTIFICATES
══════════════════════════════════════ */
let allCertificates = [];

function buildCertCard(c) {
  const imgEl = c.imageUrl
    ? `<img class="cert-img" src="${c.imageUrl}" alt="${c.title}" loading="lazy" />`
    : `<div class="cert-img-placeholder"><i class="fas fa-certificate"></i></div>`;
  const verifyBtn = c.verifyUrl
    ? `<a href="${c.verifyUrl}" target="_blank" rel="noopener" class="cert-verify"><i class="fas fa-external-link-alt"></i> Verify</a>`
    : '';
  const adminBtns = isAdminUser() ? `
    <div class="cert-admin-btns">
      <button class="cert-edit-btn"   title="Edit"><i class="fas fa-pen"></i></button>
      <button class="cert-delete-btn" title="Delete"><i class="fas fa-trash-alt"></i></button>
    </div>` : '';

  const card = document.createElement('div');
  card.className  = 'cert-card reveal';
  card.dataset.id = c._id;
  card.innerHTML  = `
    ${imgEl}
    ${adminBtns}
    <div class="cert-body">
      <h3>${c.title}</h3>
      <p class="cert-issuer"><i class="fas fa-building"></i> ${c.issuer}</p>
      ${c.issueDate ? `<p class="cert-date"><i class="far fa-calendar-alt"></i> ${c.issueDate}</p>` : ''}
      ${verifyBtn}
    </div>`;

  if (isAdminUser()) {
    card.querySelector('.cert-edit-btn').addEventListener('click',   () => openEditCertModal(c));
    card.querySelector('.cert-delete-btn').addEventListener('click', () => deleteCertificate(c._id, card));
  }
  observer.observe(card);
  return card;
}

function renderCertificates(certs) {
  const grid  = $('certGrid');
  const empty = $('certEmpty');
  grid.querySelectorAll('.cert-card').forEach(c => c.remove());
  $('certLoading').classList.add('hidden');
  if (!certs.length) { empty.classList.remove('hidden'); return; }
  empty.classList.add('hidden');
  certs.forEach(c => grid.appendChild(buildCertCard(c)));
}

async function fetchCertificates() {
  try {
    const res  = await fetch(`${API}/certificates`);
    const data = await res.json();
    if (data.success) { allCertificates = data.certificates; renderCertificates(allCertificates); }
  } catch { $('certLoading').classList.add('hidden'); }
}

async function deleteCertificate(id, cardEl) {
  if (!confirm('Delete this certificate?')) return;
  try {
    const res  = await fetch(`${API}/certificates/${id}`, { method: 'DELETE', headers: authHeader() });
    const data = await res.json();
    if (data.success) {
      allCertificates = allCertificates.filter(c => c._id !== id);
      cardEl.style.transition = 'opacity 0.3s, transform 0.3s';
      cardEl.style.opacity    = '0';
      cardEl.style.transform  = 'scale(0.95)';
      setTimeout(() => { cardEl.remove(); if (!allCertificates.length) $('certEmpty').classList.remove('hidden'); }, 300);
      showToast('Certificate deleted.', 'success');
    } else showToast(data.message || 'Delete failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
}

/* Add certificate modal */
$('openAddCertModal').addEventListener('click', () => {
  $('addCertForm').reset();
  $('addCertModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
});
const closeAddCertModal = () => { $('addCertModal').classList.add('hidden'); document.body.style.overflow = ''; };
$('closeAddCertModal').addEventListener('click',  closeAddCertModal);
$('cancelAddCertModal').addEventListener('click', closeAddCertModal);
$('addCertModal').addEventListener('click', e => { if (e.target === $('addCertModal')) closeAddCertModal(); });

$('addCertForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn  = $('addCertForm').querySelector('[type="submit"]');
  btn.disabled = true;
  try {
    const res  = await fetch(`${API}/certificates`, {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title:     $('cTitle').value.trim(),
        issuer:    $('cIssuer').value.trim(),
        issueDate: $('cDate').value.trim(),
        verifyUrl: $('cVerify').value.trim(),
        imageUrl:  $('cImage').value.trim(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      allCertificates.unshift(data.certificate);
      renderCertificates(allCertificates);
      closeAddCertModal();
      showToast('Certificate added!', 'success');
    } else showToast(data.message || 'Failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
  finally { btn.disabled = false; }
});

/* Edit certificate modal */
function openEditCertModal(c) {
  $('eCertId').value  = c._id;
  $('eCTitle').value  = c.title     || '';
  $('eCIssuer').value = c.issuer    || '';
  $('eCDate').value   = c.issueDate || '';
  $('eCVerify').value = c.verifyUrl || '';
  $('eCImage').value  = c.imageUrl  || '';
  $('editCertModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
const closeEditCertModal = () => { $('editCertModal').classList.add('hidden'); document.body.style.overflow = ''; };
$('closeEditCertModal').addEventListener('click',  closeEditCertModal);
$('cancelEditCertModal').addEventListener('click', closeEditCertModal);
$('editCertModal').addEventListener('click', e => { if (e.target === $('editCertModal')) closeEditCertModal(); });

$('editCertForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id  = $('eCertId').value;
  const btn = $('editCertForm').querySelector('[type="submit"]');
  btn.disabled = true;
  try {
    const res  = await fetch(`${API}/certificates/${id}`, {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title:     $('eCTitle').value.trim(),
        issuer:    $('eCIssuer').value.trim(),
        issueDate: $('eCDate').value.trim(),
        verifyUrl: $('eCVerify').value.trim(),
        imageUrl:  $('eCImage').value.trim(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      allCertificates = allCertificates.map(c => c._id === id ? data.certificate : c);
      renderCertificates(allCertificates);
      closeEditCertModal();
      showToast('Certificate updated!', 'success');
    } else showToast(data.message || 'Update failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
  finally { btn.disabled = false; }
});

/* ══════════════════════════════════════
   TESTIMONIALS
══════════════════════════════════════ */
let allTestimonials = [];

function buildTestimonialCard(t) {
  const avatarEl = t.photoUrl
    ? `<img class="testimonial-avatar" src="${t.photoUrl}" alt="${t.name}" />`
    : `<div class="testimonial-avatar-placeholder">${t.name.charAt(0).toUpperCase()}</div>`;
  const adminBtns = isAdminUser() ? `
    <div class="testimonial-admin-btns">
      <button class="testimonial-edit-btn"   title="Edit"><i class="fas fa-pen"></i></button>
      <button class="testimonial-delete-btn" title="Delete"><i class="fas fa-trash-alt"></i></button>
    </div>` : '';

  const card = document.createElement('div');
  card.className  = 'testimonial-card reveal';
  card.dataset.id = t._id;
  card.innerHTML  = `
    ${adminBtns}
    <div class="testimonial-quote"><i class="fas fa-quote-left"></i></div>
    <p class="testimonial-message">${t.message}</p>
    <div class="testimonial-person">
      ${avatarEl}
      <div class="testimonial-info">
        <h4>${t.name}</h4>
        ${t.role ? `<p>${t.role}</p>` : ''}
      </div>
    </div>`;

  if (isAdminUser()) {
    card.querySelector('.testimonial-edit-btn').addEventListener('click',   () => openEditTestimonialModal(t));
    card.querySelector('.testimonial-delete-btn').addEventListener('click', () => deleteTestimonial(t._id, card));
  }
  observer.observe(card);
  return card;
}

function renderTestimonials(testimonials) {
  const grid  = $('testimonialsGrid');
  const empty = $('testimonialEmpty');
  grid.querySelectorAll('.testimonial-card').forEach(c => c.remove());
  $('testimonialLoading').classList.add('hidden');
  if (!testimonials.length) { empty.classList.remove('hidden'); return; }
  empty.classList.add('hidden');
  testimonials.forEach(t => grid.appendChild(buildTestimonialCard(t)));
}

async function fetchTestimonials() {
  try {
    const res  = await fetch(`${API}/testimonials`);
    const data = await res.json();
    if (data.success) { allTestimonials = data.testimonials; renderTestimonials(allTestimonials); }
  } catch { $('testimonialLoading').classList.add('hidden'); }
}

async function deleteTestimonial(id, cardEl) {
  if (!confirm('Delete this testimonial?')) return;
  try {
    const res  = await fetch(`${API}/testimonials/${id}`, { method: 'DELETE', headers: authHeader() });
    const data = await res.json();
    if (data.success) {
      allTestimonials = allTestimonials.filter(t => t._id !== id);
      cardEl.style.transition = 'opacity 0.3s, transform 0.3s';
      cardEl.style.opacity    = '0';
      cardEl.style.transform  = 'scale(0.95)';
      setTimeout(() => { cardEl.remove(); if (!allTestimonials.length) $('testimonialEmpty').classList.remove('hidden'); }, 300);
      showToast('Testimonial deleted.', 'success');
    } else showToast(data.message || 'Delete failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
}

/* Add testimonial modal */
$('openAddTestimonialModal').addEventListener('click', () => {
  $('addTestimonialForm').reset();
  $('addTestimonialModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
});
const closeAddTestimonialModal = () => { $('addTestimonialModal').classList.add('hidden'); document.body.style.overflow = ''; };
$('closeAddTestimonialModal').addEventListener('click',  closeAddTestimonialModal);
$('cancelAddTestimonialModal').addEventListener('click', closeAddTestimonialModal);
$('addTestimonialModal').addEventListener('click', e => { if (e.target === $('addTestimonialModal')) closeAddTestimonialModal(); });

$('addTestimonialForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('addTestimonialForm').querySelector('[type="submit"]');
  btn.disabled = true;
  try {
    const res  = await fetch(`${API}/testimonials`, {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name:     $('tName').value.trim(),
        role:     $('tRole').value.trim(),
        message:  $('tMessage').value.trim(),
        photoUrl: $('tPhoto').value.trim(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      allTestimonials.unshift(data.testimonial);
      renderTestimonials(allTestimonials);
      closeAddTestimonialModal();
      showToast('Testimonial added!', 'success');
    } else showToast(data.message || 'Failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
  finally { btn.disabled = false; }
});

/* Edit testimonial modal */
function openEditTestimonialModal(t) {
  $('eTestimonialId').value = t._id;
  $('eTName').value         = t.name     || '';
  $('eTRole').value         = t.role     || '';
  $('eTMessage').value      = t.message  || '';
  $('eTPhoto').value        = t.photoUrl || '';
  $('editTestimonialModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
const closeEditTestimonialModal = () => { $('editTestimonialModal').classList.add('hidden'); document.body.style.overflow = ''; };
$('closeEditTestimonialModal').addEventListener('click',  closeEditTestimonialModal);
$('cancelEditTestimonialModal').addEventListener('click', closeEditTestimonialModal);
$('editTestimonialModal').addEventListener('click', e => { if (e.target === $('editTestimonialModal')) closeEditTestimonialModal(); });

$('editTestimonialForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id  = $('eTestimonialId').value;
  const btn = $('editTestimonialForm').querySelector('[type="submit"]');
  btn.disabled = true;
  try {
    const res  = await fetch(`${API}/testimonials/${id}`, {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name:     $('eTName').value.trim(),
        role:     $('eTRole').value.trim(),
        message:  $('eTMessage').value.trim(),
        photoUrl: $('eTPhoto').value.trim(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      allTestimonials = allTestimonials.map(t => t._id === id ? data.testimonial : t);
      renderTestimonials(allTestimonials);
      closeEditTestimonialModal();
      showToast('Testimonial updated!', 'success');
    } else showToast(data.message || 'Update failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
  finally { btn.disabled = false; }
});

/* Show add buttons for admin */
function initAdminSections() {
  const admin = isAdminUser();
  $('addCertWrap').classList.toggle('hidden', !admin);
  $('addTestimonialWrap').classList.toggle('hidden', !admin);
  $('addExperienceWrap').classList.toggle('hidden', !admin);
}

/* ══════════════════════════════════════
   WORK EXPERIENCE
══════════════════════════════════════ */
let allExperiences = [];

function buildExperienceCard(exp) {
  const logoEl = exp.logoUrl
    ? `<img class="exp-logo" src="${exp.logoUrl}" alt="${exp.company}" />`
    : `<div class="exp-logo-placeholder"><i class="fas fa-building"></i></div>`;

  const period = exp.startDate
    ? `${exp.startDate} — ${exp.endDate || '<span class="exp-present">Present</span>'}`
    : (exp.endDate || '');

  const typeBadge = exp.type
    ? `<span class="exp-type-badge">${exp.type}</span>` : '';

  const locationEl = exp.location
    ? `<p class="exp-location"><i class="fas fa-map-marker-alt"></i> ${exp.location}</p>` : '';

  const descEl = exp.description
    ? `<p class="exp-desc">${exp.description}</p>` : '';

  const adminBtns = isAdminUser() ? `
    <div class="exp-admin-btns">
      <button class="exp-edit-btn"   title="Edit"><i class="fas fa-pen"></i></button>
      <button class="exp-delete-btn" title="Delete"><i class="fas fa-trash-alt"></i></button>
    </div>` : '';

  const card = document.createElement('div');
  card.className  = 'exp-card reveal';
  card.dataset.id = exp._id;
  card.innerHTML  = `
    <div class="exp-left">
      ${logoEl}
      <div class="exp-timeline-line"></div>
    </div>
    <div class="exp-right">
      ${adminBtns}
      <div class="exp-header">
        <div>
          <h3 class="exp-role">${exp.role}</h3>
          <p class="exp-company">${exp.company} ${typeBadge}</p>
        </div>
        <div class="exp-meta">
          ${period ? `<p class="exp-period"><i class="far fa-calendar-alt"></i> ${period}</p>` : ''}
          ${locationEl}
        </div>
      </div>
      ${descEl}
    </div>`;

  if (isAdminUser()) {
    card.querySelector('.exp-edit-btn').addEventListener('click',   () => openEditExperienceModal(exp));
    card.querySelector('.exp-delete-btn').addEventListener('click', () => deleteExperience(exp._id, card));
  }
  observer.observe(card);
  return card;
}

function renderExperiences(experiences) {
  const timeline = $('experienceTimeline');
  const empty    = $('experienceEmpty');
  timeline.querySelectorAll('.exp-card').forEach(c => c.remove());
  $('experienceLoading').classList.add('hidden');
  if (!experiences.length) { empty.classList.remove('hidden'); return; }
  empty.classList.add('hidden');
  experiences.forEach(exp => timeline.appendChild(buildExperienceCard(exp)));
}

async function fetchExperiences() {
  try {
    const res  = await fetch(`${API}/experience`);
    const data = await res.json();
    if (data.success) { allExperiences = data.experiences; renderExperiences(allExperiences); }
  } catch { $('experienceLoading').classList.add('hidden'); }
}

async function deleteExperience(id, cardEl) {
  if (!confirm('Delete this experience?')) return;
  try {
    const res  = await fetch(`${API}/experience/${id}`, { method: 'DELETE', headers: authHeader() });
    const data = await res.json();
    if (data.success) {
      allExperiences = allExperiences.filter(e => e._id !== id);
      cardEl.style.transition = 'opacity 0.3s, transform 0.3s';
      cardEl.style.opacity    = '0';
      cardEl.style.transform  = 'scale(0.95)';
      setTimeout(() => { cardEl.remove(); if (!allExperiences.length) $('experienceEmpty').classList.remove('hidden'); }, 300);
      showToast('Experience deleted.', 'success');
    } else showToast(data.message || 'Delete failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
}

/* Add experience modal */
$('openAddExperienceModal').addEventListener('click', () => {
  $('addExperienceForm').reset();
  $('addExperienceModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
});
const closeAddExperienceModal = () => { $('addExperienceModal').classList.add('hidden'); document.body.style.overflow = ''; };
$('closeAddExperienceModal').addEventListener('click',  closeAddExperienceModal);
$('cancelAddExperienceModal').addEventListener('click', closeAddExperienceModal);
$('addExperienceModal').addEventListener('click', e => { if (e.target === $('addExperienceModal')) closeAddExperienceModal(); });

$('addExperienceForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('addExperienceForm').querySelector('[type="submit"]');
  btn.disabled = true;
  try {
    const res  = await fetch(`${API}/experience`, {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role:        $('exRole').value.trim(),
        company:     $('exCompany').value.trim(),
        type:        $('exType').value,
        location:    $('exLocation').value.trim(),
        startDate:   $('exStart').value.trim(),
        endDate:     $('exEnd').value.trim(),
        description: $('exDesc').value.trim(),
        logoUrl:     $('exLogo').value.trim(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      allExperiences.unshift(data.experience);
      renderExperiences(allExperiences);
      closeAddExperienceModal();
      showToast('Experience added!', 'success');
    } else showToast(data.message || 'Failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
  finally { btn.disabled = false; }
});

/* Edit experience modal */
function openEditExperienceModal(exp) {
  $('eExpId').value      = exp._id;
  $('eExRole').value     = exp.role        || '';
  $('eExCompany').value  = exp.company     || '';
  $('eExType').value     = exp.type        || 'Internship';
  $('eExLocation').value = exp.location    || '';
  $('eExStart').value    = exp.startDate   || '';
  $('eExEnd').value      = exp.endDate     || '';
  $('eExDesc').value     = exp.description || '';
  $('eExLogo').value     = exp.logoUrl     || '';
  $('editExperienceModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
const closeEditExperienceModal = () => { $('editExperienceModal').classList.add('hidden'); document.body.style.overflow = ''; };
$('closeEditExperienceModal').addEventListener('click',  closeEditExperienceModal);
$('cancelEditExperienceModal').addEventListener('click', closeEditExperienceModal);
$('editExperienceModal').addEventListener('click', e => { if (e.target === $('editExperienceModal')) closeEditExperienceModal(); });

$('editExperienceForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id  = $('eExpId').value;
  const btn = $('editExperienceForm').querySelector('[type="submit"]');
  btn.disabled = true;
  try {
    const res  = await fetch(`${API}/experience/${id}`, {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role:        $('eExRole').value.trim(),
        company:     $('eExCompany').value.trim(),
        type:        $('eExType').value,
        location:    $('eExLocation').value.trim(),
        startDate:   $('eExStart').value.trim(),
        endDate:     $('eExEnd').value.trim(),
        description: $('eExDesc').value.trim(),
        logoUrl:     $('eExLogo').value.trim(),
      }),
    });
    const data = await res.json();
    if (data.success) {
      allExperiences = allExperiences.map(e => e._id === id ? data.experience : e);
      renderExperiences(allExperiences);
      closeEditExperienceModal();
      showToast('Experience updated!', 'success');
    } else showToast(data.message || 'Update failed.', 'error');
  } catch { showToast('Cannot reach server.', 'error'); }
  finally { btn.disabled = false; }
});

/* ══════════════════════════════════════
   INIT
══════════════════════════════════════ */
updateAuthUI();
fetchProjects();
loadProfileImage();
fetchCertificates();
fetchExperiences();
fetchTestimonials();
initAdminSections();
loadCvUrl();