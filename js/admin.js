/* Admin panel — full CRUD + GitHub Pages live publishing */
let DATA = null;
let SECTION = 'hero';

(async () => {
  DATA = await DataManager.load();
  checkAuth();
})();

/* ─── Auth ────────────────────────────────────────────────── */
function checkAuth() {
  document.getElementById('auth-label').textContent = 'Admin password';
  document.getElementById('auth-hint').textContent = 'Default: Spectre — change it in Settings after login.';
  document.getElementById('auth-form').addEventListener('submit', e => {
    e.preventDefault();
    const pass = document.getElementById('auth-pass').value.trim();
    if (!pass) return;
    if (DataManager.checkPassword(pass)) {
      document.getElementById('auth').classList.add('gone');
      document.getElementById('app').classList.remove('gone');
      initApp();
    } else {
      document.getElementById('auth-err').textContent = 'Incorrect password.';
    }
  });
}

/* ─── App init ────────────────────────────────────────────── */
function initApp() {
  applyTheme(DATA.settings);
  bindSidebar();
  showSection('hero');
  bindTopBar();
  bindGlobalActions();
  updatePublishStatus();
}

function applyTheme(s) {
  if (!s) return;
  if (s.accentColor1) document.documentElement.style.setProperty('--a1', s.accentColor1);
  if (s.accentColor2) document.documentElement.style.setProperty('--a2', s.accentColor2);
}

/* ─── Sidebar ─────────────────────────────────────────────── */
function bindSidebar() {
  document.querySelectorAll('.sb-item').forEach(btn => {
    btn.addEventListener('click', () => {
      SECTION = btn.dataset.sec;
      document.querySelectorAll('.sb-item').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      showSection(SECTION);
    });
  });
}

/* ─── Top bar ─────────────────────────────────────────────── */
function bindTopBar() {
  document.getElementById('save-btn').addEventListener('click', () => {
    saveSection();
    DataManager.save(DATA);
    showSaveIndicator('Saved locally ✓');
  });
}

function showSaveIndicator(msg) {
  const el = document.getElementById('save-indicator');
  el.textContent = msg;
  el.style.opacity = '1';
  setTimeout(() => { el.style.opacity = '0'; }, 2500);
}

/* ─── Global actions ──────────────────────────────────────── */
function bindGlobalActions() {
  document.getElementById('btn-publish').addEventListener('click', publishToGitHub);

  document.getElementById('btn-import').addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json';
    input.onchange = async e => {
      const file = e.target.files[0];
      if (!file) return;
      const result = DataManager.importJSON(await file.text());
      if (result.ok) {
        DATA = result.data;
        applyTheme(DATA.settings);
        showSection(SECTION);
        toast('Data imported successfully!', 'ok');
      } else {
        toast('Import failed: invalid JSON', 'err');
      }
    };
    input.click();
  });

  document.getElementById('btn-preview').addEventListener('click', () => {
    window.open('index.html', '_blank');
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    if (!confirm('Reset all data to defaults? This cannot be undone.')) return;
    DataManager.reset();
    location.reload();
  });
}

/* ─── GitHub API publish ──────────────────────────────────── */
async function publishToGitHub() {
  saveSection();
  DataManager.save(DATA);

  const cfg = getGHConfig();
  if (!cfg.token || !cfg.owner || !cfg.repo) {
    // Guide user to configure
    document.querySelectorAll('.sb-item').forEach(b => b.classList.remove('on'));
    document.querySelector('[data-sec="github"]').classList.add('on');
    showSection('github');
    toast('Configure GitHub settings first, then publish.', 'err');
    return;
  }

  setPublishState('loading');

  const jsonStr = DataManager.exportJSON();
  // Encode to base64 (handles unicode)
  const encoded = btoa(unescape(encodeURIComponent(jsonStr)));
  const filePath = 'data/portfolio.json';
  const apiBase = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${filePath}`;
  const headers = {
    'Authorization': `Bearer ${cfg.token}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  try {
    // 1. Get current file SHA (required for update)
    let sha = null;
    const getRes = await fetch(apiBase, { headers });
    if (getRes.ok) {
      sha = (await getRes.json()).sha;
    } else if (getRes.status !== 404) {
      const err = await getRes.json();
      throw new Error(err.message || `GitHub API error ${getRes.status}`);
    }

    // 2. Write updated file
    const body = {
      message: `Update portfolio — ${new Date().toLocaleString()}`,
      content: encoded,
      branch: cfg.branch || 'main'
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiBase, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (putRes.ok) {
      setPublishState('success');
      toast('🎉 Published! Your site will update in ~60 seconds.', 'ok');
      saveLastPublished();
    } else {
      const err = await putRes.json();
      throw new Error(err.message || `GitHub API error ${putRes.status}`);
    }
  } catch (e) {
    setPublishState('error');
    toast(`Publish failed: ${e.message}`, 'err');
  }
}

function setPublishState(state) {
  const btn = document.getElementById('btn-publish');
  const icon = document.getElementById('publish-icon');
  const label = document.getElementById('publish-label');
  if (state === 'loading') {
    btn.disabled = true;
    icon.textContent = '⏳';
    label.textContent = 'Publishing...';
  } else if (state === 'success') {
    btn.disabled = false;
    icon.textContent = '✅';
    label.textContent = 'Published!';
    setTimeout(() => { icon.textContent = '🚀'; label.textContent = 'Publish to Live Site'; }, 3000);
  } else if (state === 'error') {
    btn.disabled = false;
    icon.textContent = '❌';
    label.textContent = 'Publish Failed';
    setTimeout(() => { icon.textContent = '🚀'; label.textContent = 'Publish to Live Site'; }, 3000);
  } else {
    btn.disabled = false;
    icon.textContent = '🚀';
    label.textContent = 'Publish to Live Site';
  }
}

/* ─── GitHub config (stored in localStorage) ─────────────── */
function getGHConfig() {
  try {
    const s = JSON.parse(localStorage.getItem('gh_config') || '{}');
    return {
      owner:  s.owner  || 'MRoy03',
      repo:   s.repo   || 'Portfolio',
      branch: s.branch || 'main',
      token:  s.token  || ''
    };
  } catch {
    return { owner: 'MRoy03', repo: 'Portfolio', branch: 'main', token: '' };
  }
}

function saveGHConfig(cfg) {
  localStorage.setItem('gh_config', JSON.stringify(cfg));
}

function saveLastPublished() {
  localStorage.setItem('last_published', new Date().toISOString());
  updatePublishStatus();
}

function updatePublishStatus() {
  const el = document.getElementById('publish-status');
  const last = localStorage.getItem('last_published');
  if (last && el) {
    const d = new Date(last);
    el.textContent = `Last published: ${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
}

/* ─── GitHub settings panel ───────────────────────────────── */
function renderGitHubPanel() {
  const cfg = getGHConfig();
  document.getElementById('panel-github').innerHTML = `
    <div class="form-wrap">
      <div class="gh-info-box">
        <div class="gh-info-icon">ℹ️</div>
        <div>
          <strong>How live publishing works</strong><br>
          When you click <strong>Publish to Live Site</strong>, the admin panel sends your portfolio data directly to your GitHub repo using the GitHub API. GitHub Pages then rebuilds your site automatically (takes ~30–60 seconds).
        </div>
      </div>

      <div class="form-divider"></div>

      <div class="fgrp">
        <label class="flabel">GitHub Username / Owner</label>
        <input class="finput" id="gh-owner" value="${esc(cfg.owner)}" placeholder="yourusername">
      </div>
      <div class="frow">
        <div class="fgrp">
          <label class="flabel">Repository Name</label>
          <input class="finput" id="gh-repo" value="${esc(cfg.repo)}" placeholder="yourusername.github.io">
        </div>
        <div class="fgrp">
          <label class="flabel">Branch</label>
          <input class="finput" id="gh-branch" value="${esc(cfg.branch || 'main')}" placeholder="main">
        </div>
      </div>

      <div class="fgrp">
        <label class="flabel">Personal Access Token</label>
        <div style="position:relative">
          <input class="finput" id="gh-token" type="password" value="${esc(cfg.token)}" placeholder="github_pat_..." style="padding-right:80px">
          <button onclick="toggleTokenVisibility()" class="token-toggle" id="token-toggle">Show</button>
        </div>
        <div class="field-hint">Stored only in your browser — never sent anywhere except GitHub's API.</div>
      </div>

      <div class="gh-steps">
        <div class="gh-steps-title">How to get a Personal Access Token:</div>
        <ol>
          <li>Go to <strong>GitHub.com → Settings → Developer settings</strong></li>
          <li>Click <strong>Personal access tokens → Tokens (classic)</strong></li>
          <li>Click <strong>Generate new token (classic)</strong></li>
          <li>Select scope: <code>repo</code> (full control of private repositories)</li>
          <li>Click <strong>Generate token</strong> and paste it above</li>
        </ol>
      </div>

      <div style="display:flex;gap:10px;margin-top:8px">
        <button class="add-btn" onclick="saveGHSettings()" style="flex:1">💾 Save GitHub Settings</button>
        <button class="add-btn" onclick="testGHConnection()" id="gh-test-btn" style="flex:1;background:rgba(6,182,212,.08);border-color:rgba(6,182,212,.3);color:var(--a2)">🔌 Test Connection</button>
      </div>

      <div id="gh-test-result" style="margin-top:12px;font-size:.82rem;min-height:20px"></div>

      <div class="form-divider"></div>
      <div style="font-size:.78rem;color:var(--txt3)">
        ⚡ After publishing, your portfolio updates automatically. No terminal, no git commands needed.
      </div>
    </div>`;
}

function toggleTokenVisibility() {
  const inp = document.getElementById('gh-token');
  const btn = document.getElementById('token-toggle');
  if (inp.type === 'password') { inp.type = 'text'; btn.textContent = 'Hide'; }
  else { inp.type = 'password'; btn.textContent = 'Show'; }
}

function saveGHSettings() {
  saveGHConfig({
    owner: val('gh-owner'),
    repo: val('gh-repo'),
    branch: val('gh-branch') || 'main',
    token: val('gh-token')
  });
  toast('GitHub settings saved!', 'ok');
}

async function testGHConnection() {
  const btn = document.getElementById('gh-test-btn');
  const result = document.getElementById('gh-test-result');
  const cfg = { owner: val('gh-owner'), repo: val('gh-repo'), token: val('gh-token') };

  if (!cfg.token || !cfg.owner || !cfg.repo) {
    result.innerHTML = '<span style="color:var(--danger)">❌ Fill in all fields first.</span>';
    return;
  }

  btn.textContent = '⏳ Testing...';
  btn.disabled = true;
  result.textContent = '';

  try {
    const res = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}`, {
      headers: {
        'Authorization': `Bearer ${cfg.token}`,
        'Accept': 'application/vnd.github+json'
      }
    });
    const data = await res.json();
    if (res.ok) {
      result.innerHTML = `<span style="color:var(--success)">✅ Connected! Repository: <strong>${data.full_name}</strong>${data.private ? ' (private)' : ' (public)'}. GitHub Pages: ${data.has_pages ? 'enabled ✓' : 'not enabled yet'}</span>`;
    } else {
      result.innerHTML = `<span style="color:var(--danger)">❌ ${data.message || 'Connection failed'}. Check your token and repo name.</span>`;
    }
  } catch (e) {
    result.innerHTML = `<span style="color:var(--danger)">❌ Network error: ${e.message}</span>`;
  }

  btn.textContent = '🔌 Test Connection';
  btn.disabled = false;
}

/* ─── Section router ──────────────────────────────────────── */
function showSection(name) {
  document.querySelectorAll('.section-panel').forEach(p => p.classList.remove('on'));
  const panel = document.getElementById('panel-' + name);
  if (panel) panel.classList.add('on');
  const titles = {
    hero: ['Hero Section', 'Name, title, tagline, social links'],
    about: ['About Section', 'Bio, contact details, profile photo'],
    education: ['Education', 'Degrees, institutions, achievements'],
    skills: ['Skills', 'Skill categories and proficiency levels'],
    certificates: ['Certificates', 'Certifications and credentials'],
    projects: ['Projects & Creations', 'Portfolio items and links'],
    experience: ['Experience', 'Work history, roles and responsibilities'],
    hobbies: ['Activities & Hobbies', 'Personal interests with media'],
    resume: ['Resume / CV', 'Upload PDF or image of your resume'],
    settings: ['Site Settings', 'Theme colors and admin password'],
    github: ['GitHub Deploy', 'Connect to publish changes live']
  };
  const [title, sub] = titles[name] || ['Section', ''];
  setText('top-title', title);
  setText('top-sub', sub);
  renderPanel(name);
}

function renderPanel(name) {
  switch (name) {
    case 'hero': renderHeroPanel(); break;
    case 'about': renderAboutPanel(); break;
    case 'education': renderEducationPanel(); break;
    case 'skills': renderSkillsPanel(); break;
    case 'certificates': renderCertsPanel(); break;
    case 'projects': renderProjectsPanel(); break;
    case 'experience': renderExperiencePanel(); break;
    case 'hobbies': renderHobbiesPanel(); break;
    case 'resume': renderResumePanel(); break;
    case 'settings': renderSettingsPanel(); break;
    case 'github': renderGitHubPanel(); break;
  }
}

function saveSection() {
  switch (SECTION) {
    case 'hero': saveHero(); break;
    case 'about': saveAbout(); break;
    case 'settings': saveSettings(); break;
    case 'github': saveGHSettings(); break;
    case 'resume': saveResume(); break;
    // list sections (experience, hobbies, education, skills, certs, projects) auto-save per item
  }
}

/* ─── Hero ────────────────────────────────────────────────── */
function renderHeroPanel() {
  const h = DATA.hero || {};
  const sl = h.socialLinks || {};
  document.getElementById('panel-hero').innerHTML = `
    <div class="form-wrap">
      <div class="fgrp">
        <label class="flabel">Profile Photo</label>
        ${imgUploadWidget('hero-photo', h.profileImage, 'Profile photo')}
      </div>
      <div class="fgrp">
        <label class="flabel">Full Name</label>
        <input class="finput" id="f-name" value="${esc(h.name)}" placeholder="Your Name">
      </div>
      <div class="fgrp">
        <label class="flabel">Title / Role</label>
        <input class="finput" id="f-title" value="${esc(h.title)}" placeholder="Creative Developer & Designer">
      </div>
      <div class="fgrp">
        <label class="flabel">Tagline</label>
        <input class="finput" id="f-subtitle" value="${esc(h.subtitle)}" placeholder="A brief line about what you do">
      </div>
      <div class="form-divider"></div>
      <div class="flabel" style="margin-bottom:14px">Social Links <span class="opt">optional</span></div>
      ${['github','linkedin','twitter','instagram','email'].map(k => `
        <div class="fgrp">
          <label class="flabel">${k.charAt(0).toUpperCase() + k.slice(1)}${k === 'email' ? ' Address' : ' URL'}</label>
          <input class="finput" id="f-${k}" value="${esc(sl[k])}" placeholder="${k === 'email' ? 'you@email.com' : 'https://...'}">
        </div>`).join('')}
    </div>`;
  bindImgUpload('hero-photo', b64 => { if (!DATA.hero) DATA.hero = {}; DATA.hero.profileImage = b64; });
}

function saveHero() {
  if (!DATA.hero) DATA.hero = {};
  DATA.hero.name = val('f-name');
  DATA.hero.title = val('f-title');
  DATA.hero.subtitle = val('f-subtitle');
  if (!DATA.hero.socialLinks) DATA.hero.socialLinks = {};
  ['github','linkedin','twitter','instagram','email'].forEach(k => {
    DATA.hero.socialLinks[k] = val('f-' + k);
  });
}

/* ─── About ───────────────────────────────────────────────── */
function renderAboutPanel() {
  const a = DATA.about || {};
  document.getElementById('panel-about').innerHTML = `
    <div class="form-wrap">
      <div class="fgrp">
        <label class="flabel">Bio / About Me</label>
        <textarea class="ftextarea" id="f-bio" rows="7" placeholder="Tell visitors about yourself...">${esc(a.bio)}</textarea>
      </div>
      <div class="frow">
        <div class="fgrp"><label class="flabel">Phone <span class="opt">optional</span></label>
          <input class="finput" id="f-phone" value="${esc(a.phone)}" placeholder="+1 (555) 000-0000"></div>
        <div class="fgrp"><label class="flabel">Location <span class="opt">optional</span></label>
          <input class="finput" id="f-location" value="${esc(a.location)}" placeholder="City, Country"></div>
      </div>
      <div class="frow">
        <div class="fgrp"><label class="flabel">Website <span class="opt">optional</span></label>
          <input class="finput" id="f-website" value="${esc(a.website)}" placeholder="https://yoursite.com"></div>
        <div class="fgrp"><label class="flabel">Resume URL <span class="opt">optional</span></label>
          <input class="finput" id="f-resume" value="${esc(a.resumeUrl)}" placeholder="https://drive.google.com/..."></div>
      </div>
    </div>`;
}

function saveAbout() {
  if (!DATA.about) DATA.about = {};
  DATA.about.bio = val('f-bio');
  DATA.about.phone = val('f-phone');
  DATA.about.location = val('f-location');
  DATA.about.website = val('f-website');
  DATA.about.resumeUrl = val('f-resume');
}

/* ─── Education ───────────────────────────────────────────── */
function renderEducationPanel() {
  if (!DATA.education) DATA.education = [];
  document.getElementById('panel-education').innerHTML = `
    <div class="form-wrap">
      <div id="edu-list" class="list-wrap"></div>
      <button class="add-btn" onclick="addEducation()">+ Add Education</button>
    </div>`;
  renderEduList();
}

function renderEduList() {
  const list = document.getElementById('edu-list');
  if (!list) return;
  list.innerHTML = DATA.education.map((e, i) => `
    <div class="li-card">
      <div class="li-head">
        <div class="li-info">
          <div class="li-title">${esc(e.degree)} in ${esc(e.field)}</div>
          <div class="li-sub">${esc(e.institution)} · ${esc(e.startYear)}${e.endYear ? '–' + esc(e.endYear) : ''}</div>
        </div>
        <div class="li-actions">
          <button class="ic-btn edit" onclick="toggleForm('edu-form-${i}')" title="Edit">✏️</button>
          <button class="ic-btn del" onclick="deleteEdu(${i})" title="Delete">🗑️</button>
        </div>
      </div>
      <div class="li-form" id="edu-form-${i}">
        <div class="frow">
          <div class="fgrp"><label class="flabel">Degree</label>
            <input class="finput" id="ef-degree-${i}" value="${esc(e.degree)}" placeholder="Bachelor of Science"></div>
          <div class="fgrp"><label class="flabel">Field of Study</label>
            <input class="finput" id="ef-field-${i}" value="${esc(e.field)}" placeholder="Computer Science"></div>
        </div>
        <div class="fgrp"><label class="flabel">Institution</label>
          <input class="finput" id="ef-inst-${i}" value="${esc(e.institution)}" placeholder="University Name"></div>
        <div class="frow">
          <div class="fgrp"><label class="flabel">Start Year</label>
            <input class="finput" id="ef-sy-${i}" value="${esc(e.startYear)}" placeholder="2020"></div>
          <div class="fgrp"><label class="flabel">End Year <span class="opt">or 'Present'</span></label>
            <input class="finput" id="ef-ey-${i}" value="${esc(e.endYear)}" placeholder="2024"></div>
        </div>
        <div class="fgrp"><label class="flabel">Grade / Result <span class="opt">optional</span></label>
          <input class="finput" id="ef-grade-${i}" value="${esc(e.grade)}" placeholder="First Class Honours"></div>
        <div class="fgrp"><label class="flabel">Description <span class="opt">optional</span></label>
          <textarea class="ftextarea" id="ef-desc-${i}" rows="3" placeholder="Notable achievements...">${esc(e.description)}</textarea></div>
        <button class="add-btn" style="margin-top:4px" onclick="saveEdu(${i})">💾 Save Entry</button>
      </div>
    </div>`).join('') || emptyListMsg();
}

function addEducation() {
  DATA.education.push({ id: DataManager.generateId('edu'), degree: 'New Degree', field: 'Field', institution: '', startYear: '', endYear: '', grade: '', description: '' });
  renderEduList();
  toggleForm('edu-form-' + (DATA.education.length - 1));
}

function saveEdu(i) {
  const e = DATA.education[i];
  e.degree = val(`ef-degree-${i}`); e.field = val(`ef-field-${i}`);
  e.institution = val(`ef-inst-${i}`); e.startYear = val(`ef-sy-${i}`);
  e.endYear = val(`ef-ey-${i}`); e.grade = val(`ef-grade-${i}`);
  e.description = val(`ef-desc-${i}`);
  DataManager.save(DATA); renderEduList();
  toast('Education entry saved!', 'ok');
}

function deleteEdu(i) {
  if (!confirm('Delete this entry?')) return;
  DATA.education.splice(i, 1); DataManager.save(DATA); renderEduList();
}

/* ─── Skills ──────────────────────────────────────────────── */
function renderSkillsPanel() {
  if (!DATA.skills) DATA.skills = [];
  document.getElementById('panel-skills').innerHTML = `
    <div class="form-wrap">
      <div id="skills-list" class="list-wrap"></div>
      <button class="add-btn" onclick="addSkillCat()">+ Add Skill Category</button>
    </div>`;
  renderSkillList();
}

function renderSkillList() {
  const list = document.getElementById('skills-list');
  if (!list) return;
  list.innerHTML = DATA.skills.map((cat, ci) => `
    <div class="li-card">
      <div class="li-head">
        <div class="li-info">
          <div class="li-title">${esc(cat.category)}</div>
          <div class="li-sub">${(cat.items || []).length} skill${(cat.items || []).length !== 1 ? 's' : ''}</div>
        </div>
        <div class="li-actions">
          <button class="ic-btn edit" onclick="toggleForm('sk-form-${ci}')" title="Edit">✏️</button>
          <button class="ic-btn del" onclick="deleteCat(${ci})" title="Delete">🗑️</button>
        </div>
      </div>
      <div class="li-form" id="sk-form-${ci}">
        <div class="fgrp"><label class="flabel">Category Name</label>
          <input class="finput" id="sk-cat-${ci}" value="${esc(cat.category)}" placeholder="Frontend Development"></div>
        <div class="flabel" style="margin:12px 0 6px">Skills in this category</div>
        <div class="sk-items" id="sk-items-${ci}">
          ${(cat.items || []).map((item, si) => skItemHtml(ci, si, item)).join('')}
        </div>
        <button class="add-sk" onclick="addSkillItem(${ci})">+ Add Skill</button>
        <button class="add-btn" style="margin-top:10px" onclick="saveSkillCat(${ci})">💾 Save Category</button>
      </div>
    </div>`).join('') || emptyListMsg();
}

function skItemHtml(ci, si, item) {
  return `<div class="sk-sub" id="sk-sub-${ci}-${si}">
    <input class="finput" id="ski-name-${ci}-${si}" value="${esc(item.name)}" placeholder="Skill name">
    <input class="finput" id="ski-lv-${ci}-${si}" type="number" min="0" max="100" value="${item.level}" placeholder="85" title="Proficiency 0-100">
    <button class="sk-del" onclick="deleteSkillItem(${ci},${si})" title="Remove">✕</button>
  </div>`;
}

function addSkillCat() {
  DATA.skills.push({ id: DataManager.generateId('cat'), category: 'New Category', items: [{ name: 'New Skill', level: 80 }] });
  renderSkillList();
  toggleForm('sk-form-' + (DATA.skills.length - 1));
}

function addSkillItem(ci) {
  if (!DATA.skills[ci].items) DATA.skills[ci].items = [];
  const si = DATA.skills[ci].items.length;
  DATA.skills[ci].items.push({ name: '', level: 75 });
  document.getElementById('sk-items-' + ci)?.insertAdjacentHTML('beforeend', skItemHtml(ci, si, { name: '', level: 75 }));
}

function deleteSkillItem(ci, si) {
  DATA.skills[ci].items.splice(si, 1);
  DataManager.save(DATA); renderSkillList();
}

function saveSkillCat(ci) {
  DATA.skills[ci].category = val(`sk-cat-${ci}`);
  const items = [];
  DATA.skills[ci].items.forEach((_, si) => {
    const n = val(`ski-name-${ci}-${si}`);
    const lv = Math.min(100, Math.max(0, parseInt(val(`ski-lv-${ci}-${si}`)) || 0));
    if (n) items.push({ name: n, level: lv });
  });
  DATA.skills[ci].items = items;
  DataManager.save(DATA); renderSkillList();
  toast('Skills saved!', 'ok');
}

function deleteCat(ci) {
  if (!confirm('Delete this category?')) return;
  DATA.skills.splice(ci, 1); DataManager.save(DATA); renderSkillList();
}

/* ─── Certificates ────────────────────────────────────────── */
function renderCertsPanel() {
  if (!DATA.certificates) DATA.certificates = [];
  document.getElementById('panel-certificates').innerHTML = `
    <div class="form-wrap">
      <div id="certs-list" class="list-wrap"></div>
      <button class="add-btn" onclick="addCert()">+ Add Certificate</button>
    </div>`;
  renderCertList();
}

function renderCertList() {
  const list = document.getElementById('certs-list');
  if (!list) return;
  list.innerHTML = DATA.certificates.map((c, i) => `
    <div class="li-card">
      <div class="li-head">
        <div class="li-info">
          <div class="li-title">${esc(c.title)}</div>
          <div class="li-sub">${esc(c.issuer)} · ${esc(c.date)}</div>
        </div>
        <div class="li-actions">
          <button class="ic-btn edit" onclick="toggleForm('cert-form-${i}')" title="Edit">✏️</button>
          <button class="ic-btn del" onclick="deleteCert(${i})" title="Delete">🗑️</button>
        </div>
      </div>
      <div class="li-form" id="cert-form-${i}">
        <div class="fgrp"><label class="flabel">Certificate Image <span class="opt">optional</span></label>
          ${imgUploadWidget(`cert-img-${i}`, c.image, c.title)}</div>
        <div class="fgrp"><label class="flabel">Title</label>
          <input class="finput" id="cf-title-${i}" value="${esc(c.title)}" placeholder="AWS Cloud Practitioner"></div>
        <div class="frow">
          <div class="fgrp"><label class="flabel">Issuer</label>
            <input class="finput" id="cf-issuer-${i}" value="${esc(c.issuer)}" placeholder="Amazon Web Services"></div>
          <div class="fgrp"><label class="flabel">Date</label>
            <input class="finput" id="cf-date-${i}" value="${esc(c.date)}" placeholder="December 2023"></div>
        </div>
        <div class="fgrp"><label class="flabel">Credential URL <span class="opt">optional</span></label>
          <input class="finput" id="cf-url-${i}" value="${esc(c.credentialUrl)}" placeholder="https://..."></div>
        <button class="add-btn" style="margin-top:4px" onclick="saveCert(${i})">💾 Save</button>
      </div>
    </div>`).join('') || emptyListMsg();
  DATA.certificates.forEach((_, i) => {
    bindImgUpload(`cert-img-${i}`, b64 => { DATA.certificates[i].image = b64; });
  });
}

function addCert() {
  DATA.certificates.push({ id: DataManager.generateId('cert'), title: 'New Certificate', issuer: '', date: '', image: '', credentialUrl: '' });
  renderCertList();
  toggleForm('cert-form-' + (DATA.certificates.length - 1));
}

function saveCert(i) {
  const c = DATA.certificates[i];
  c.title = val(`cf-title-${i}`); c.issuer = val(`cf-issuer-${i}`);
  c.date = val(`cf-date-${i}`); c.credentialUrl = val(`cf-url-${i}`);
  DataManager.save(DATA); renderCertList();
  toast('Certificate saved!', 'ok');
}

function deleteCert(i) {
  if (!confirm('Delete this certificate?')) return;
  DATA.certificates.splice(i, 1); DataManager.save(DATA); renderCertList();
}

/* ─── Projects ────────────────────────────────────────────── */
function renderProjectsPanel() {
  if (!DATA.projects) DATA.projects = [];
  document.getElementById('panel-projects').innerHTML = `
    <div class="form-wrap">
      <div id="proj-list" class="list-wrap"></div>
      <button class="add-btn" onclick="addProject()">+ Add Project</button>
    </div>`;
  renderProjList();
}

function renderProjList() {
  const list = document.getElementById('proj-list');
  if (!list) return;
  list.innerHTML = DATA.projects.map((p, i) => `
    <div class="li-card">
      <div class="li-head">
        <div class="li-info">
          <div class="li-title">${esc(p.title)}</div>
          <div class="li-sub">${esc(p.category)}${p.tags && p.tags.length ? ' · ' + p.tags.join(', ') : ''}</div>
        </div>
        <div class="li-actions">
          <button class="ic-btn edit" onclick="toggleForm('proj-form-${i}')" title="Edit">✏️</button>
          <button class="ic-btn del" onclick="deleteProject(${i})" title="Delete">🗑️</button>
        </div>
      </div>
      <div class="li-form" id="proj-form-${i}">
        <div class="fgrp"><label class="flabel">Project Image <span class="opt">optional</span></label>
          ${imgUploadWidget(`proj-img-${i}`, p.image, p.title)}</div>
        <div class="frow">
          <div class="fgrp"><label class="flabel">Title</label>
            <input class="finput" id="pf-title-${i}" value="${esc(p.title)}" placeholder="My Project"></div>
          <div class="fgrp"><label class="flabel">Category</label>
            <input class="finput" id="pf-cat-${i}" value="${esc(p.category)}" placeholder="Web Development"></div>
        </div>
        <div class="fgrp"><label class="flabel">Description</label>
          <textarea class="ftextarea" id="pf-desc-${i}" rows="3" placeholder="What does this project do?">${esc(p.description)}</textarea></div>
        <div class="fgrp"><label class="flabel">Tags <span class="opt">press Enter to add</span></label>
          <div class="tags-wrap" id="tags-wrap-${i}">
            ${(p.tags || []).map(t => tagChipHtml(t)).join('')}
            <input class="tag-inp" placeholder="React, Node.js..." onkeydown="addTag(event,${i})">
          </div></div>
        <div class="frow">
          <div class="fgrp"><label class="flabel">Live URL <span class="opt">optional</span></label>
            <input class="finput" id="pf-live-${i}" value="${esc(p.liveUrl)}" placeholder="https://..."></div>
          <div class="fgrp"><label class="flabel">GitHub URL <span class="opt">optional</span></label>
            <input class="finput" id="pf-gh-${i}" value="${esc(p.githubUrl)}" placeholder="https://github.com/..."></div>
        </div>
        <button class="add-btn" style="margin-top:4px" onclick="saveProject(${i})">💾 Save</button>
      </div>
    </div>`).join('') || emptyListMsg();
  DATA.projects.forEach((_, i) => {
    bindImgUpload(`proj-img-${i}`, b64 => { DATA.projects[i].image = b64; });
  });
}

function tagChipHtml(tag) {
  return `<span class="tag-chip">${esc(tag)}<button type="button" onclick="removeTag(this)">✕</button></span>`;
}
function addTag(e, i) {
  if (e.key !== 'Enter' && e.key !== ',') return;
  e.preventDefault();
  const inp = e.target, tag = inp.value.trim().replace(/,$/, '');
  if (!tag) return;
  inp.insertAdjacentHTML('beforebegin', tagChipHtml(tag));
  inp.value = '';
}
function removeTag(btn) { btn.closest('.tag-chip').remove(); }
function getTags(i) {
  return Array.from(document.querySelectorAll(`#tags-wrap-${i} .tag-chip`)).map(c => c.textContent.slice(0, -1).trim());
}

function addProject() {
  DATA.projects.push({ id: DataManager.generateId('proj'), title: 'New Project', description: '', category: 'Web Development', image: '', tags: [], liveUrl: '', githubUrl: '' });
  renderProjList();
  toggleForm('proj-form-' + (DATA.projects.length - 1));
}

function saveProject(i) {
  const p = DATA.projects[i];
  p.title = val(`pf-title-${i}`); p.category = val(`pf-cat-${i}`);
  p.description = val(`pf-desc-${i}`); p.tags = getTags(i);
  p.liveUrl = val(`pf-live-${i}`); p.githubUrl = val(`pf-gh-${i}`);
  DataManager.save(DATA); renderProjList();
  toast('Project saved!', 'ok');
}

function deleteProject(i) {
  if (!confirm('Delete this project?')) return;
  DATA.projects.splice(i, 1); DataManager.save(DATA); renderProjList();
}

/* ─── Settings ────────────────────────────────────────────── */
function renderSettingsPanel() {
  const s = DATA.settings || {};
  document.getElementById('panel-settings').innerHTML = `
    <div class="form-wrap">
      <div class="fgrp">
        <label class="flabel">Site Title <span class="opt">(browser tab name)</span></label>
        <input class="finput" id="st-title" value="${esc(s.siteTitle)}" placeholder="My Portfolio">
      </div>
      <div class="form-divider"></div>
      <div class="fgrp">
        <label class="flabel">Primary Accent Color</label>
        <div class="color-row">
          <input type="color" id="st-c1" value="${s.accentColor1 || '#8b5cf6'}" oninput="syncColor('st-c1','st-c1t')">
          <input class="finput" id="st-c1t" value="${esc(s.accentColor1 || '#8b5cf6')}" placeholder="#8b5cf6" oninput="syncColorText('st-c1t','st-c1')" style="max-width:140px">
          <span style="font-size:.75rem;color:var(--txt3)">Purple (default)</span>
        </div>
      </div>
      <div class="fgrp">
        <label class="flabel">Secondary Accent Color</label>
        <div class="color-row">
          <input type="color" id="st-c2" value="${s.accentColor2 || '#06b6d4'}" oninput="syncColor('st-c2','st-c2t')">
          <input class="finput" id="st-c2t" value="${esc(s.accentColor2 || '#06b6d4')}" placeholder="#06b6d4" oninput="syncColorText('st-c2t','st-c2')" style="max-width:140px">
          <span style="font-size:.75rem;color:var(--txt3)">Cyan (default)</span>
        </div>
      </div>
      <div class="form-divider"></div>
      <div class="fgrp">
        <label class="flabel">Change Admin Password</label>
        <div class="frow">
          <input class="finput" id="st-newpass" type="password" placeholder="New password (min 4 chars)">
          <button class="add-btn" style="height:40px;white-space:nowrap" onclick="changePassword()">Update Password</button>
        </div>
      </div>
    </div>`;
}

function syncColor(cid, tid) { document.getElementById(tid).value = document.getElementById(cid).value; }
function syncColorText(tid, cid) {
  const v = document.getElementById(tid).value;
  if (/^#[0-9a-f]{6}$/i.test(v)) document.getElementById(cid).value = v;
}

function saveSettings() {
  if (!DATA.settings) DATA.settings = {};
  DATA.settings.siteTitle = val('st-title');
  DATA.settings.accentColor1 = val('st-c1t') || val('st-c1');
  DATA.settings.accentColor2 = val('st-c2t') || val('st-c2');
  applyTheme(DATA.settings);
}

function changePassword() {
  const p = val('st-newpass');
  if (!p || p.length < 4) { toast('Password must be at least 4 characters', 'err'); return; }
  DataManager.setPassword(p);
  document.getElementById('st-newpass').value = '';
  toast('Password updated!', 'ok');
}

/* ─── Image upload ────────────────────────────────────────── */
function imgUploadWidget(id, currentSrc, label, accept) {
  const isPdf = currentSrc && currentSrc.startsWith('data:application/pdf');
  const prev = currentSrc
    ? `<div class="img-preview" id="prev-${id}">
        ${isPdf
          ? `<div style="padding:10px;background:rgba(139,92,246,.1);border-radius:8px;font-size:.8rem;color:var(--a1)">📄 PDF uploaded</div>`
          : `<img src="${currentSrc}" alt="${esc(label)}">`}
        <button class="img-remove" onclick="removeImg('${id}')">✕</button>
       </div>`
    : `<div class="img-preview" id="prev-${id}" style="display:none"></div>`;
  return `
    <div class="img-upload" id="upload-${id}">
      <input type="file" accept="${accept||'image/*'}" id="file-${id}" onchange="handleImgUpload('${id}')">
      <div class="up-icon">📁</div>
      <div class="up-txt">Click or drag & drop to upload</div>
      <div class="up-sub">${accept&&accept.includes('pdf') ? 'PDF, PNG, JPG — stored as base64' : 'PNG, JPG, WebP, GIF — stored as base64'}</div>
    </div>
    ${prev}`;
}

function bindImgUpload(id, callback, accept) {
  const area = document.getElementById('upload-' + id);
  if (!area) return;
  area._cb = callback;
  const inp = document.getElementById('file-' + id);
  if (inp && accept) inp.accept = accept;
  area.addEventListener('dragover', e => { e.preventDefault(); area.classList.add('drag'); });
  area.addEventListener('dragleave', () => area.classList.remove('drag'));
  area.addEventListener('drop', e => {
    e.preventDefault(); area.classList.remove('drag');
    const file = e.dataTransfer.files[0];
    if (file) processFile(id, file, callback);
  });
}

function handleImgUpload(id) {
  const inp = document.getElementById('file-' + id);
  const file = inp && inp.files[0];
  if (!file) return;
  const area = document.getElementById('upload-' + id);
  processFile(id, file, area && area._cb);
}

function processFile(id, file, callback) {
  const reader = new FileReader();
  const isPdf = file.type === 'application/pdf';
  reader.onload = e => {
    const b64 = e.target.result;
    const prev = document.getElementById('prev-' + id);
    if (prev) {
      prev.style.display = '';
      prev.innerHTML = isPdf
        ? `<div style="padding:10px;background:rgba(139,92,246,.1);border-radius:8px;font-size:.8rem;color:var(--a1)">📄 ${file.name} uploaded</div><button class="img-remove" onclick="removeImg('${id}')">✕</button>`
        : `<img src="${b64}" alt="preview"><button class="img-remove" onclick="removeImg('${id}')">✕</button>`;
    }
    if (callback) callback(b64, file);
  };
  reader.readAsDataURL(file);
}

function removeImg(id) {
  const prev = document.getElementById('prev-' + id);
  if (prev) { prev.innerHTML = ''; prev.style.display = 'none'; }
  const area = document.getElementById('upload-' + id);
  if (area && area._cb) area._cb('');
}

/* ─── Toast ───────────────────────────────────────────────── */
function toast(msg, type = 'ok') {
  const host = document.getElementById('toast-host');
  if (!host) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span class="ti">${type === 'ok' ? '✅' : '❌'}</span><span>${msg}</span>`;
  host.appendChild(t);
  setTimeout(() => t.remove(), 5000);
}

/* ─── Experience Panel ────────────────────────────────────── */
function renderExperiencePanel() {
  if (!DATA.experience) DATA.experience = [];
  document.getElementById('panel-experience').innerHTML = `
    <div class="form-wrap">
      <div id="exp-list" class="list-wrap"></div>
      <button class="add-btn" onclick="addExp()">+ Add Experience</button>
    </div>`;
  renderExpList();
}

function renderExpList() {
  const list = document.getElementById('exp-list');
  if (!list) return;
  list.innerHTML = DATA.experience.map((e, i) => `
    <div class="li-card">
      <div class="li-head">
        <div class="li-info">
          <div class="li-title">${esc(e.role)} @ ${esc(e.company)}</div>
          <div class="li-sub">${esc(e.from)}${e.to ? ' — ' + esc(e.to) : ' — Present'} · ${esc(e.type||'')}</div>
        </div>
        <div class="li-actions">
          <button class="ic-btn edit" onclick="toggleExpForm(${i})">✏️</button>
          <button class="ic-btn del" onclick="deleteExp(${i})">🗑️</button>
        </div>
      </div>
      <div class="li-form" id="exp-form-${i}">
        <div class="fgrp"><label class="flabel">Company Logo <span class="opt">optional</span></label>
          ${imgUploadWidget('exp-logo-'+i, e.logo, e.company)}
        </div>
        <div class="frow">
          <div class="fgrp"><label class="flabel">Role / Position</label>
            <input class="finput" id="ef-role-${i}" value="${esc(e.role)}" placeholder="Software Developer"></div>
          <div class="fgrp"><label class="flabel">Company</label>
            <input class="finput" id="ef-comp-${i}" value="${esc(e.company)}" placeholder="Company Name"></div>
        </div>
        <div class="frow">
          <div class="fgrp"><label class="flabel">Employment Type</label>
            <select class="fselect" id="ef-type-${i}">
              ${['Full-time','Part-time','Internship','Contract','Freelance','Volunteer'].map(t =>
                `<option${e.type===t?' selected':''}>${t}</option>`).join('')}
            </select></div>
          <div class="fgrp"><label class="flabel">Location <span class="opt">optional</span></label>
            <input class="finput" id="ef-loc-${i}" value="${esc(e.location)}" placeholder="Remote / City, Country"></div>
        </div>
        <div class="frow">
          <div class="fgrp"><label class="flabel">From</label>
            <input class="finput" id="ef-from-${i}" value="${esc(e.from)}" placeholder="Jan 2022"></div>
          <div class="fgrp"><label class="flabel">To <span class="opt">leave blank for Present</span></label>
            <input class="finput" id="ef-to-${i}" value="${esc(e.to)}" placeholder="Dec 2024 or blank"></div>
        </div>
        <div class="fgrp"><label class="flabel">Description / Responsibilities</label>
          <textarea class="ftextarea" id="ef-desc-${i}" rows="4" placeholder="What did you do, build, achieve?">${esc(e.description)}</textarea></div>
        <div class="fgrp"><label class="flabel">Skills Used <span class="opt">press Enter to add</span></label>
          <div class="tags-wrap" id="exp-tags-${i}">${(e.skills||[]).map(t=>tagChipHtml(t)).join('')}
            <input class="tag-inp" placeholder="React, Python..." onkeydown="addTag(event,${i},'exp-tags-${i}')">
          </div></div>
        <button class="add-btn" style="margin-top:4px" onclick="saveExp(${i})">💾 Save Entry</button>
      </div>
    </div>`).join('') || emptyListMsg();
  DATA.experience.forEach((e, i) => bindImgUpload('exp-logo-'+i, b64 => { DATA.experience[i].logo = b64; }));
}

function toggleExpForm(i) { document.getElementById('exp-form-'+i)?.classList.toggle('open'); }

function addExp() {
  DATA.experience.push({ id: DataManager.generateId('exp'), role:'New Role', company:'Company', type:'Full-time', location:'', from:'', to:'', description:'', skills:[], logo:'' });
  renderExpList();
  toggleExpForm(DATA.experience.length - 1);
}

function saveExp(i) {
  const e = DATA.experience[i];
  e.role = val(`ef-role-${i}`); e.company = val(`ef-comp-${i}`);
  e.type = document.getElementById(`ef-type-${i}`)?.value || '';
  e.location = val(`ef-loc-${i}`); e.from = val(`ef-from-${i}`); e.to = val(`ef-to-${i}`);
  e.description = val(`ef-desc-${i}`);
  e.skills = getTagsFrom(`exp-tags-${i}`);
  DataManager.save(DATA); renderExpList(); toast('Experience saved!','ok');
}

function deleteExp(i) {
  if (!confirm('Delete this entry?')) return;
  DATA.experience.splice(i,1); DataManager.save(DATA); renderExpList();
}

/* ─── Hobbies Panel ───────────────────────────────────────── */
function renderHobbiesPanel() {
  if (!DATA.hobbies) DATA.hobbies = [];
  document.getElementById('panel-hobbies').innerHTML = `
    <div class="form-wrap">
      <div id="hob-list" class="list-wrap"></div>
      <button class="add-btn" onclick="addHobby()">+ Add Activity</button>
    </div>`;
  renderHobList();
}

function renderHobList() {
  const list = document.getElementById('hob-list');
  if (!list) return;
  list.innerHTML = DATA.hobbies.map((h, i) => `
    <div class="li-card">
      <div class="li-head">
        <div class="li-info">
          <div class="li-title">${esc(h.title)}</div>
          <div class="li-sub">${esc((h.description||'').slice(0,60))}${h.description?.length>60?'…':''}</div>
        </div>
        <div class="li-actions">
          <button class="ic-btn edit" onclick="toggleHobForm(${i})">✏️</button>
          <button class="ic-btn del" onclick="deleteHobby(${i})">🗑️</button>
        </div>
      </div>
      <div class="li-form" id="hob-form-${i}">
        <div class="fgrp"><label class="flabel">Photo or Video</label>
          ${imgUploadWidget('hob-media-'+i, h.media, h.title, 'image/*,video/*')}
        </div>
        <div class="fgrp"><label class="flabel">Title</label>
          <input class="finput" id="hf-title-${i}" value="${esc(h.title)}" placeholder="Photography"></div>
        <div class="fgrp"><label class="flabel">Description</label>
          <textarea class="ftextarea" id="hf-desc-${i}" rows="3" placeholder="Tell us about this hobby...">${esc(h.description)}</textarea></div>
        <button class="add-btn" style="margin-top:4px" onclick="saveHobby(${i})">💾 Save</button>
      </div>
    </div>`).join('') || emptyListMsg();
  DATA.hobbies.forEach((h, i) => bindImgUpload('hob-media-'+i, b64 => { DATA.hobbies[i].media = b64; }));
}

function toggleHobForm(i) { document.getElementById('hob-form-'+i)?.classList.toggle('open'); }

function addHobby() {
  DATA.hobbies.push({ id: DataManager.generateId('hob'), title:'New Activity', description:'', media:'' });
  renderHobList();
  toggleHobForm(DATA.hobbies.length - 1);
}

function saveHobby(i) {
  DATA.hobbies[i].title = val(`hf-title-${i}`);
  DATA.hobbies[i].description = val(`hf-desc-${i}`);
  DataManager.save(DATA); renderHobList(); toast('Activity saved!','ok');
}

function deleteHobby(i) {
  if (!confirm('Delete this activity?')) return;
  DATA.hobbies.splice(i,1); DataManager.save(DATA); renderHobList();
}

/* ─── Resume Panel ────────────────────────────────────────── */
function renderResumePanel() {
  if (!DATA.resume) DATA.resume = {};
  const r = DATA.resume;
  document.getElementById('panel-resume').innerHTML = `
    <div class="form-wrap">
      <div class="fgrp">
        <label class="flabel">Resume File <span class="opt">PDF or Image (JPG, PNG)</span></label>
        <div style="font-size:.75rem;color:var(--txt3);margin-bottom:10px">
          Upload your resume as a PDF (will be embedded and downloadable) or as an image.
          PDFs work best for a professional look.
        </div>
        ${imgUploadWidget('resume-file', r.file, 'Resume', '.pdf,image/*')}
        ${r.file ? `<div style="margin-top:8px;font-size:.78rem;color:var(--success)">✅ File uploaded · ${r.fileType||'file'}</div>` : ''}
      </div>
      <div class="fgrp"><label class="flabel">Display Title</label>
        <input class="finput" id="rf-title" value="${esc(r.title)}" placeholder="My Resume / CV"></div>
      <div class="fgrp"><label class="flabel">Description <span class="opt">optional</span></label>
        <input class="finput" id="rf-desc" value="${esc(r.description)}" placeholder="Download my latest resume..."></div>
      <div class="fgrp"><label class="flabel">Last Updated</label>
        <input class="finput" id="rf-updated" value="${esc(r.lastUpdated)}" placeholder="January 2025"></div>
    </div>`;
  bindImgUpload('resume-file', (b64, file) => {
    DATA.resume.file = b64;
    DATA.resume.fileType = file?.type || '';
  }, '.pdf,image/*');
}

function saveResume() {
  if (!DATA.resume) DATA.resume = {};
  DATA.resume.title = val('rf-title');
  DATA.resume.description = val('rf-desc');
  DATA.resume.lastUpdated = val('rf-updated');
}

/* ─── Helpers ─────────────────────────────────────────────── */
function toggleForm(id) { document.getElementById(id)?.classList.toggle('open'); }
function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
function esc(v) { return v ? String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') : ''; }
function setText(id, v) { const el = document.getElementById(id); if (el) el.textContent = v; }
function emptyListMsg() { return '<div style="color:var(--txt3);font-size:.85rem;text-align:center;padding:24px">No entries yet — add one below.</div>'; }

function getTagsFrom(containerId) {
  return Array.from(document.querySelectorAll(`#${containerId} .tag-chip`))
    .map(c => c.textContent.slice(0,-1).trim()).filter(Boolean);
}

function addTag(e, _i, containerId) {
  if (e.key !== 'Enter' && e.key !== ',') return;
  e.preventDefault();
  const inp = e.target;
  const tag = inp.value.trim().replace(/,$/, '');
  if (!tag) return;
  inp.insertAdjacentHTML('beforebegin', tagChipHtml(tag));
  inp.value = '';
}
