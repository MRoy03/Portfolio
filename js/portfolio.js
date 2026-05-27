/* Portfolio — Space Edition */
(async () => {
  const data = await DataManager.load();
  applyTheme(data.settings);
  renderAll(data);
  initSpaceCanvas();
  initNav();
  initReveal();
  initCursor();
  initBackTop();
  initFilters();
  hideLoader();
})();

function applyTheme(s) {
  if (!s) return;
  if (s.accentColor1) document.documentElement.style.setProperty('--a1', s.accentColor1);
  if (s.accentColor2) document.documentElement.style.setProperty('--a2', s.accentColor2);
  if (s.siteTitle) document.title = s.siteTitle;
}

function renderAll(d) {
  renderHero(d.hero);
  renderAbout(d.about, d.hero);
  renderEducation(d.education);
  renderSkills(d.skills);
  renderCertificates(d.certificates);
  renderProjects(d.projects);
  renderExperience(d.experience);
  renderHobbies(d.hobbies);
  renderResume(d.resume);
  renderFooter(d.hero);
}

/* ── Hero ────────────────────────────────────────────────────── */
function renderHero(h) {
  if (!h) return;
  setText('hero-name', h.name || 'Your Name');
  setText('hero-title', h.title || '');
  setText('hero-sub', h.subtitle || '');
  const sl = h.socialLinks || {};
  const s = document.getElementById('hero-social');
  if (s) s.innerHTML = buildSocials(sl);
  const eb = document.getElementById('hero-email-btn');
  if (eb && sl.email) eb.href = 'mailto:' + sl.email;
}

/* ── About ───────────────────────────────────────────────────── */
function renderAbout(a, h) {
  if (!a) return;
  const iw = document.getElementById('about-img');
  if (iw) {
    const src = (h && h.profileImage) || '';
    iw.innerHTML = src
      ? `<img src="${src}" alt="Profile">`
      : `<div class="about-img-placeholder"><span>👤</span><p>profile.jpg</p></div>`;
  }
  setText('about-bio', a.bio || '');
  setDetail('about-phone',    '📞', 'Phone',    a.phone);
  setDetail('about-location', '📍', 'Location', a.location);
  const email = a.email || ((h && h.socialLinks) ? h.socialLinks.email : '');
  setDetail('about-email',   '✉️', 'Email',    email, true);
  setDetail('about-website', '🌐', 'Website',  a.website, true);
  const rl = document.getElementById('about-resume');
  if (rl) { if (a.resumeUrl) { rl.href = a.resumeUrl; rl.style.display = ''; } else rl.style.display = 'none'; }
}

function setDetail(id, icon, label, value, isLink) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!value) { el.style.display = 'none'; return; }
  el.style.display = '';
  el.innerHTML = `
    <div class="detail-icon">${icon}</div>
    <div><div class="detail-label">${label}</div>
    <div class="detail-val">${isLink
      ? `<a href="${value.includes('@') ? 'mailto:' + value : value}" target="_blank" rel="noopener">${escHtml(value)}</a>`
      : escHtml(value)}</div></div>`;
}

/* ── Education ───────────────────────────────────────────────── */
function renderEducation(edu) {
  const c = document.getElementById('education-timeline');
  if (!c) return;
  if (!edu?.length) { c.innerHTML = emptyState('🎓', 'No education entries yet'); return; }
  c.innerHTML = edu.map((e, i) => `
    <div class="tl-item reveal d${Math.min(i+1,6)}">
      <div class="tl-dot"></div>
      <div class="tl-card">
        <div class="tl-years">${escHtml(e.startYear || '')}${e.endYear ? ' — ' + escHtml(e.endYear) : ''}</div>
        <div class="tl-degree">${escHtml(e.degree || '')}${e.field ? ' in ' + escHtml(e.field) : ''}</div>
        <div class="tl-institution">📍 ${escHtml(e.institution || '')}</div>
        ${e.grade ? `<div class="tl-grade">⭐ ${escHtml(e.grade)}</div>` : ''}
        ${e.description ? `<div class="tl-desc">${escHtml(e.description)}</div>` : ''}
      </div>
    </div>`).join('');
}

/* ── Skills ──────────────────────────────────────────────────── */
function renderSkills(skills) {
  const c = document.getElementById('skills-grid');
  if (!c) return;
  if (!skills?.length) { c.innerHTML = emptyState('⚡', 'No skills added yet'); return; }
  c.innerHTML = skills.map((cat, ci) => `
    <div class="skill-card reveal d${Math.min(ci+1,6)}">
      <div class="skill-cat">${escHtml(cat.category || 'Skills')}</div>
      ${(cat.items || []).map(item => `
        <div class="skill-row">
          <div class="skill-hd">
            <span class="skill-name">${escHtml(item.name)}</span>
            <span class="skill-pct">${item.level}%</span>
          </div>
          <div class="skill-bar"><div class="skill-fill" style="--lv:${item.level}%"></div></div>
        </div>`).join('')}
    </div>`).join('');
}

/* ── Certificates ────────────────────────────────────────────── */
function renderCertificates(certs) {
  const c = document.getElementById('certs-grid');
  if (!c) return;
  if (!certs?.length) { c.innerHTML = emptyState('🏆', 'No certificates added yet'); return; }
  c.innerHTML = certs.map((cert, i) => `
    <div class="cert-card reveal d${Math.min(i+1,6)}">
      <div class="cert-img">
        ${cert.image ? `<img src="${cert.image}" alt="${escHtml(cert.title)}">` : `<div class="cert-img-ph">🏅<span>certificate.jpg</span></div>`}
      </div>
      <div class="cert-body">
        <div class="cert-title">${escHtml(cert.title || '')}</div>
        <div class="cert-issuer">${escHtml(cert.issuer || '')}</div>
        <div class="cert-date">${escHtml(cert.date || '')}</div>
        ${cert.credentialUrl ? `<a class="cert-link" href="${cert.credentialUrl}" target="_blank" rel="noopener">View Credential →</a>` : ''}
      </div>
    </div>`).join('');
}

/* ── Projects ────────────────────────────────────────────────── */
function renderProjects(projects) {
  const c = document.getElementById('projects-grid');
  const fb = document.getElementById('filter-bar');
  if (!c) return;
  if (!projects?.length) { c.innerHTML = emptyState('🚀', 'No projects added yet'); return; }
  const cats = ['All', ...new Set(projects.map(p => p.category).filter(Boolean))];
  if (fb) fb.innerHTML = cats.map((cat, i) => `<button class="f-btn${i===0?' on':''}" data-cat="${cat}">${cat}</button>`).join('');
  c.innerHTML = projects.map((p, i) => `
    <div class="proj-card reveal d${Math.min(i+1,6)}" data-cat="${escHtml(p.category||'')}">
      <div class="proj-img">
        ${p.image ? `<img src="${p.image}" alt="${escHtml(p.title)}">` : `<div class="proj-img-ph">💡<span>${escHtml(p.title||'project')}</span></div>`}
        <div class="proj-overlay">
          ${p.liveUrl ? `<a class="ov-link primary" href="${p.liveUrl}" target="_blank" rel="noopener">🌐 Live Demo</a>` : ''}
          ${p.githubUrl ? `<a class="ov-link ghost" href="${p.githubUrl}" target="_blank" rel="noopener">⌥ GitHub</a>` : ''}
        </div>
      </div>
      <div class="proj-body">
        <div class="proj-cat">${escHtml(p.category||'')}</div>
        <div class="proj-title">${escHtml(p.title||'')}</div>
        <div class="proj-desc">${escHtml(p.description||'')}</div>
        <div class="proj-tags">${(p.tags||[]).map(t=>`<span class="proj-tag">${escHtml(t)}</span>`).join('')}</div>
      </div>
    </div>`).join('');
}

/* ── Experience ──────────────────────────────────────────────── */
function renderExperience(exp) {
  const c = document.getElementById('experience-grid');
  if (!c) return;
  if (!exp?.length) { c.innerHTML = emptyState('💼', 'No experience added yet'); return; }
  c.innerHTML = exp.map((e, i) => `
    <div class="exp-card reveal d${Math.min(i+1,6)}">
      ${e.logo
        ? `<img class="exp-logo" src="${e.logo}" alt="${escHtml(e.company)}">`
        : `<div class="exp-logo-ph">🏢</div>`}
      <div class="exp-role">${escHtml(e.role||'')}</div>
      <div class="exp-company">${escHtml(e.company||'')}</div>
      <div class="exp-meta">
        <span class="exp-date">${escHtml(e.from||'')}${e.to ? ' — ' + escHtml(e.to) : ' — Present'}</span>
        ${e.location ? `<span class="exp-loc">📍 ${escHtml(e.location)}</span>` : ''}
        ${e.type ? `<span class="exp-type">${escHtml(e.type)}</span>` : ''}
      </div>
      ${e.description ? `<div class="exp-desc">${escHtml(e.description)}</div>` : ''}
      ${(e.skills||[]).length ? `<div class="exp-skills">${e.skills.map(s=>`<span class="exp-skill">${escHtml(s)}</span>`).join('')}</div>` : ''}
    </div>`).join('');
}

/* ── Hobbies ─────────────────────────────────────────────────── */
function renderHobbies(hobbies) {
  const c = document.getElementById('hobbies-grid');
  if (!c) return;
  if (!hobbies?.length) { c.innerHTML = emptyState('🎨', 'No activities added yet'); return; }
  c.innerHTML = hobbies.map((h, i) => `
    <div class="hobby-card reveal d${Math.min(i+1,6)}">
      ${h.media
        ? `<div class="hobby-media">${h.media.startsWith('data:video')
            ? `<video src="${h.media}" autoplay muted loop playsinline></video>`
            : `<img src="${h.media}" alt="${escHtml(h.title)}">`}</div>`
        : `<div class="hobby-media-ph">🎨</div>`}
      <div class="hobby-body">
        <div class="hobby-title">${escHtml(h.title||'')}</div>
        <div class="hobby-desc">${escHtml(h.description||'')}</div>
      </div>
    </div>`).join('');
}

/* ── Resume ──────────────────────────────────────────────────── */
function renderResume(resume) {
  const c = document.getElementById('resume-display');
  if (!c) return;
  if (!resume?.file) {
    c.innerHTML = `
      <div class="resume-empty">
        <div class="re-icon">📄</div>
        <p>No resume uploaded yet. Add one via the admin panel.</p>
        <a href="admin.html" class="btn-s" style="display:inline-flex">→ Admin Panel</a>
      </div>`;
    return;
  }
  const isPdf = resume.file.startsWith('data:application/pdf');
  c.innerHTML = `
    <div class="resume-wrap">
      <div class="resume-meta">
        ${resume.title ? `<div class="resume-meta-title">${escHtml(resume.title)}</div>` : ''}
        ${resume.description ? `<div class="resume-meta-desc">${escHtml(resume.description)}</div>` : ''}
        ${resume.lastUpdated ? `<div class="resume-meta-updated">Last updated: ${escHtml(resume.lastUpdated)}</div>` : ''}
      </div>
      <div class="resume-viewer">
        ${isPdf
          ? `<embed src="${resume.file}" type="application/pdf" class="resume-pdf">`
          : `<img src="${resume.file}" alt="Resume" class="resume-img-view">`}
      </div>
      <div class="resume-actions">
        <a href="${resume.file}" download="resume${isPdf?'.pdf':'.jpg'}" class="btn-p">⬇ Download Resume</a>
        ${isPdf ? `<a href="${resume.file}" target="_blank" rel="noopener" class="btn-s">🔍 Open Full Screen</a>` : ''}
      </div>
    </div>`;
}

/* ── Footer ──────────────────────────────────────────────────── */
function renderFooter(h) {
  const le = document.getElementById('footer-logo');
  if (le && h) le.textContent = h.name || 'Portfolio';
  const se = document.getElementById('footer-social');
  if (se && h) se.innerHTML = buildSocials(h.socialLinks || {});
  const ce = document.getElementById('footer-copy');
  if (ce) ce.innerHTML = `&copy; ${new Date().getFullYear()} ${escHtml((h&&h.name)||'')}. Built with ❤️ &amp; <a href="admin.html">✦</a>`;
}

/* ── Project filters ─────────────────────────────────────────── */
function initFilters() {
  const bar = document.getElementById('filter-bar');
  if (!bar) return;
  bar.addEventListener('click', e => {
    const btn = e.target.closest('.f-btn');
    if (!btn) return;
    bar.querySelectorAll('.f-btn').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    const cat = btn.dataset.cat;
    document.querySelectorAll('.proj-card').forEach(card => {
      card.classList.toggle('hidden', cat !== 'All' && card.dataset.cat !== cat);
    });
  });
}

/* ══════════════════════════════════════════════════════════════
   SPACE CANVAS — stars · nebulae · galaxies · comets · mouse FX
   ══════════════════════════════════════════════════════════════ */
function initSpaceCanvas() {
  const canvas = document.getElementById('space-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = window.innerWidth, H = window.innerHeight;
  canvas.width = W; canvas.height = H;

  let stars = [], nebulae = [], galaxies = [], comets = [];
  let mx = -999, my = -999, mouseTrail = [], lastCometSpawn = 0;

  const STAR_COLORS = ['255,255,255','200,220,255','255,245,200','255,210,230','180,255,240','220,200,255'];
  const NEBULA_PALETTES = [
    ['139,92,246','6,182,212'],['236,72,153','139,92,246'],
    ['6,182,212','16,185,129'],['59,130,246','139,92,246'],
    ['245,158,11','236,72,153'],['16,185,129','6,182,212']
  ];

  /* ── Star ── */
  class Star {
    constructor(randY = true) {
      this.x = Math.random() * W;
      this.y = randY ? Math.random() * H : -3;
      this.r = Math.random() * 1.6 + 0.15;
      this.baseA = Math.random() * 0.7 + 0.15;
      this.a = this.baseA;
      this.phase = Math.random() * Math.PI * 2;
      this.speed = (Math.random() * 0.9 + 0.15) * 0.025;
      this.col = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
    }
    update(t) {
      this.a = this.baseA + Math.sin(this.phase + t * this.speed) * 0.22;
      this.a = Math.max(0.04, Math.min(1, this.a));
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.col},${this.a})`;
      ctx.fill();
      if (this.r > 1.1) {
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r * 5);
        g.addColorStop(0, `rgba(${this.col},${this.a * 0.28})`);
        g.addColorStop(1, 'transparent');
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r * 5, 0, Math.PI * 2);
        ctx.fillStyle = g; ctx.fill();
      }
    }
  }

  /* ── Nebula ── */
  class Nebula {
    constructor() {
      this.x = Math.random() * W;
      this.y = Math.random() * H;
      this.rx = 280 + Math.random() * 380;
      this.ry = 200 + Math.random() * 300;
      this.ang = Math.random() * Math.PI;
      const p = NEBULA_PALETTES[Math.floor(Math.random() * NEBULA_PALETTES.length)];
      this.c1 = p[0]; this.c2 = p[1];
      this.a = 0.022 + Math.random() * 0.032;
      this.vx = (Math.random() - 0.5) * 0.022;
      this.vy = (Math.random() - 0.5) * 0.022;
      this.va = (Math.random() - 0.5) * 0.00018;
    }
    update() {
      this.x += this.vx; this.y += this.vy; this.ang += this.va;
      if (this.x < -this.rx * 2) this.x = W + this.rx;
      if (this.x > W + this.rx * 2) this.x = -this.rx;
      if (this.y < -this.ry * 2) this.y = H + this.ry;
      if (this.y > H + this.ry * 2) this.y = -this.ry;
    }
    draw() {
      ctx.save();
      ctx.translate(this.x, this.y); ctx.rotate(this.ang);
      ctx.scale(1, this.ry / this.rx);
      const g = ctx.createRadialGradient(0,0,0,0,0,this.rx);
      g.addColorStop(0, `rgba(${this.c1},${this.a})`);
      g.addColorStop(0.45, `rgba(${this.c2},${this.a * 0.55})`);
      g.addColorStop(1, 'transparent');
      ctx.beginPath(); ctx.arc(0,0,this.rx,0,Math.PI*2);
      ctx.fillStyle = g; ctx.fill();
      ctx.restore();
    }
  }

  /* ── Galaxy cluster ── */
  class Galaxy {
    constructor() {
      this.cx = Math.random() * W;
      this.cy = Math.random() * H;
      this.r = 70 + Math.random() * 110;
      this.rot = 0;
      this.rotSpeed = (Math.random() - 0.5) * 0.00008;
      this.col = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
      this.pts = Array.from({ length: 50 + Math.floor(Math.random() * 60) }, () => ({
        a: Math.random() * Math.PI * 2,
        d: Math.pow(Math.random(), 0.45) * this.r,
        r: Math.random() * 0.7 + 0.1,
        ba: Math.random() * 0.5 + 0.1,
        ph: Math.random() * Math.PI * 2,
        sp: Math.random() * 0.035
      }));
    }
    update(t) {
      this.rot += this.rotSpeed;
      this.pts.forEach(p => { p.ca = p.ba + Math.sin(p.ph + t * p.sp) * 0.15; });
    }
    draw() {
      this.pts.forEach(p => {
        const a = p.a + this.rot;
        const x = this.cx + Math.cos(a) * p.d;
        const y = this.cy + Math.sin(a) * p.d * 0.38;
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${this.col},${Math.max(0, p.ca || p.ba)})`;
        ctx.fill();
      });
    }
  }

  /* ── Comet ── */
  class Comet {
    constructor() {
      const top = Math.random() < 0.6;
      if (top) { this.x = Math.random() * W * 0.85; this.y = -15; }
      else { this.x = -15; this.y = Math.random() * H * 0.55; }
      const angle = 0.28 + Math.random() * 0.52;
      const spd = 9 + Math.random() * 11;
      this.vx = Math.cos(angle) * spd; this.vy = Math.sin(angle) * spd;
      this.trail = []; this.maxTrail = 28 + Math.floor(Math.random() * 22);
      this.sz = 1.5 + Math.random() * 1.8;
      this.alive = true;
      this.col = Math.random() < 0.65 ? '255,255,255' : '190,220,255';
    }
    update() {
      this.trail.unshift({ x: this.x, y: this.y });
      if (this.trail.length > this.maxTrail) this.trail.pop();
      this.x += this.vx; this.y += this.vy;
      if (this.x > W + 120 || this.y > H + 120) this.alive = false;
    }
    draw() {
      this.trail.forEach((pt, i) => {
        const t = 1 - i / this.trail.length;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(.1, this.sz * t * 0.6), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${this.col},${t * 0.85})`; ctx.fill();
      });
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.sz * 5);
      g.addColorStop(0, `rgba(${this.col},1)`);
      g.addColorStop(0.35, `rgba(${this.col},0.45)`);
      g.addColorStop(1, 'transparent');
      ctx.beginPath(); ctx.arc(this.x, this.y, this.sz * 5, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
    }
  }

  /* ── Mouse events ── */
  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    mouseTrail.push({ x: mx, y: my, t: Date.now() });
    if (mouseTrail.length > 32) mouseTrail.shift();
  });

  /* ── Mouse constellation + comet trail ── */
  function drawMouseFX() {
    if (mx < -100) return;
    const DIST = 145;
    const near = stars.filter(s => {
      const dx = s.x - mx, dy = s.y - my;
      return dx * dx + dy * dy < DIST * DIST;
    });

    // Lines from cursor to nearby stars
    near.forEach(s => {
      const d = Math.hypot(s.x - mx, s.y - my);
      const alpha = (1 - d / DIST);
      const grad = ctx.createLinearGradient(mx, my, s.x, s.y);
      grad.addColorStop(0, `rgba(139,92,246,${alpha * 0.55})`);
      grad.addColorStop(1, `rgba(6,182,212,${alpha * 0.12})`);
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(s.x, s.y);
      ctx.strokeStyle = grad; ctx.lineWidth = 0.75; ctx.stroke();
    });

    // Connect nearby stars to each other
    for (let i = 0; i < near.length; i++) {
      for (let j = i + 1; j < near.length; j++) {
        const d = Math.hypot(near[i].x - near[j].x, near[i].y - near[j].y);
        if (d < 95) {
          ctx.beginPath(); ctx.moveTo(near[i].x, near[i].y); ctx.lineTo(near[j].x, near[j].y);
          ctx.strokeStyle = `rgba(139,92,246,${(1 - d / 95) * 0.14})`;
          ctx.lineWidth = 0.5; ctx.stroke();
        }
      }
    }

    // Mouse comet trail (fading streak behind cursor)
    const now = Date.now();
    for (let i = 1; i < mouseTrail.length; i++) {
      const age = (now - mouseTrail[i].t) / 700;
      if (age > 1) continue;
      const frac = i / mouseTrail.length;
      const alpha = (1 - age) * frac * 0.48;
      const width = 1.4 * frac;
      ctx.beginPath();
      ctx.moveTo(mouseTrail[i - 1].x, mouseTrail[i - 1].y);
      ctx.lineTo(mouseTrail[i].x, mouseTrail[i].y);
      const g = ctx.createLinearGradient(mouseTrail[i-1].x, mouseTrail[i-1].y, mouseTrail[i].x, mouseTrail[i].y);
      g.addColorStop(0, `rgba(139,92,246,${alpha})`);
      g.addColorStop(1, `rgba(6,182,212,${alpha * 0.4})`);
      ctx.strokeStyle = g; ctx.lineWidth = width; ctx.stroke();
    }

    // Glow dot at cursor
    const cg = ctx.createRadialGradient(mx, my, 0, mx, my, 18);
    cg.addColorStop(0, 'rgba(139,92,246,0.18)');
    cg.addColorStop(1, 'transparent');
    ctx.beginPath(); ctx.arc(mx, my, 18, 0, Math.PI * 2);
    ctx.fillStyle = cg; ctx.fill();
  }

  /* ── Init ── */
  function build() {
    stars   = Array.from({ length: 360 }, () => new Star());
    nebulae = Array.from({ length: 6  }, () => new Nebula());
    galaxies= Array.from({ length: 3  }, () => new Galaxy());
  }

  window.addEventListener('resize', () => {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    build();
  });

  /* ── Render loop ── */
  function loop(ts) {
    ctx.clearRect(0, 0, W, H);
    const t = ts * 0.001;

    nebulae.forEach(n => { n.update(); n.draw(); });
    galaxies.forEach(g => { g.update(t); g.draw(); });
    stars.forEach(s => { s.update(t); s.draw(); });

    comets = comets.filter(c => c.alive);
    comets.forEach(c => { c.update(); c.draw(); });
    if (ts - lastCometSpawn > 7000 + Math.random() * 12000) {
      comets.push(new Comet());
      lastCometSpawn = ts;
    }

    drawMouseFX();
    requestAnimationFrame(loop);
  }

  build();
  requestAnimationFrame(loop);
}

/* ── Navigation ──────────────────────────────────────────────── */
function initNav() {
  const nav  = document.querySelector('nav');
  const prog = document.getElementById('scroll-progress');
  const tog  = document.getElementById('nav-toggle');
  const mob  = document.getElementById('mobile-nav');

  window.addEventListener('scroll', () => {
    const sy  = window.scrollY;
    const max = document.body.scrollHeight - window.innerHeight;
    if (prog) prog.style.width = (sy / max * 100) + '%';
    if (nav)  nav.classList.toggle('scrolled', sy > 60);
    document.querySelectorAll('section[id]').forEach(sec => {
      const top = sec.offsetTop - 100, bot = top + sec.offsetHeight;
      const lnk = document.querySelector(`.nav-links a[href="#${sec.id}"]`);
      if (lnk) lnk.classList.toggle('active', sy >= top && sy < bot);
    });
  });

  if (tog && mob) {
    tog.addEventListener('click', () => { tog.classList.toggle('open'); mob.classList.toggle('open'); });
    mob.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      tog.classList.remove('open'); mob.classList.remove('open');
    }));
  }
}

/* ── Intersection observer ───────────────────────────────────── */
function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('.skill-fill').forEach(b => b.classList.add('go'));
      obs.unobserve(e.target);
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));

  const skObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) e.target.querySelectorAll('.skill-fill').forEach(b => b.classList.add('go'));
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('.skill-card').forEach(el => skObs.observe(el));
}

/* ── Custom cursor ───────────────────────────────────────────── */
function initCursor() {
  const cur  = document.getElementById('cursor');
  const ring = document.getElementById('cursor-ring');
  if (!cur || !ring) return;
  let rx = 0, ry = 0;
  document.addEventListener('mousemove', e => {
    cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px';
    requestAnimationFrame(() => {
      rx += (e.clientX - rx) * 0.1; ry += (e.clientY - ry) * 0.1;
      ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
    });
  });
  document.addEventListener('mousedown', () => { cur.classList.add('click'); ring.classList.add('click'); });
  document.addEventListener('mouseup',   () => { cur.classList.remove('click'); ring.classList.remove('click'); });
  document.querySelectorAll('a,button,.cert-card,.proj-card,.exp-card,.hobby-card').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('hover'));
    el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
  });
}

/* ── Back to top ─────────────────────────────────────────────── */
function initBackTop() {
  const btn = document.getElementById('back-top');
  if (!btn) return;
  window.addEventListener('scroll', () => btn.classList.toggle('show', window.scrollY > 400));
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ── Loader ──────────────────────────────────────────────────── */
function hideLoader() {
  setTimeout(() => { document.getElementById('loader')?.classList.add('hidden'); }, 1500);
}

/* ── Helpers ─────────────────────────────────────────────────── */
function setText(id, v) { const e = document.getElementById(id); if (e) e.textContent = v; }

function escHtml(s) {
  return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function emptyState(icon, msg) {
  return `<div class="empty-state"><div class="es-icon">${icon}</div><p>${msg}</p><a href="admin.html">→ Open Admin Panel</a></div>`;
}

function buildSocials(sl) {
  const map = { github:['⌥','GitHub'], linkedin:['in','LinkedIn'], twitter:['𝕏','Twitter'], instagram:['◻','Instagram'], email:['✉','Email'] };
  return Object.entries(map).map(([k,[ic,label]]) => {
    if (!sl[k]) return '';
    const href = k === 'email' ? `mailto:${sl[k]}` : sl[k];
    return `<a href="${href}" target="${k==='email'?'_self':'_blank'}" rel="noopener" title="${label}">${ic}</a>`;
  }).join('');
}
