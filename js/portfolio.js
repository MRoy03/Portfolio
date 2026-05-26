/* Portfolio renderer + animations */
(async () => {
  const data = await DataManager.load();
  applyTheme(data.settings);
  renderAll(data);
  initCanvas();
  initNav();
  initReveal();
  initCursor();
  initBackTop();
  initFilters();
  hideLoader();
})();

function applyTheme(s) {
  if (!s) return;
  const r = document.documentElement.style;
  if (s.accentColor1) r.setProperty('--a1', s.accentColor1);
  if (s.accentColor2) r.setProperty('--a2', s.accentColor2);
  if (s.siteTitle) document.title = s.siteTitle;
}

function renderAll(d) {
  renderHero(d.hero);
  renderAbout(d.about, d.hero);
  renderEducation(d.education);
  renderSkills(d.skills);
  renderCertificates(d.certificates);
  renderProjects(d.projects);
  renderFooter(d.hero);
}

/* ── Hero ─────────────────────────────────────────────────── */
function renderHero(h) {
  if (!h) return;
  setText('hero-name', h.name || 'Your Name');
  setText('hero-title', h.title || '');
  setText('hero-sub', h.subtitle || '');
  const sl = h.socialLinks || {};
  const socialEl = document.getElementById('hero-social');
  if (socialEl) socialEl.innerHTML = buildSocials(sl);
  const emailBtn = document.getElementById('hero-email-btn');
  if (emailBtn && sl.email) emailBtn.href = 'mailto:' + sl.email;
  const resumeBtn = document.getElementById('hero-resume-btn');
}

/* ── About ─────────────────────────────────────────────────── */
function renderAbout(a, h) {
  if (!a) return;
  const imgWrap = document.getElementById('about-img');
  if (imgWrap) {
    const src = (h && h.profileImage) || '';
    imgWrap.innerHTML = src
      ? `<img src="${src}" alt="Profile photo">`
      : `<div class="about-img-placeholder"><span>👤</span><p>profile.jpg</p></div>`;
  }
  setText('about-bio', a.bio || '');
  setDetail('about-phone', '📞', 'Phone', a.phone);
  setDetail('about-location', '📍', 'Location', a.location);
  setDetail('about-email', '✉️', 'Email', a.email || ((h && h.socialLinks) ? h.socialLinks.email : ''), true);
  setDetail('about-website', '🌐', 'Website', a.website, true);
  const resumeLink = document.getElementById('about-resume');
  if (resumeLink) {
    if (a.resumeUrl) { resumeLink.href = a.resumeUrl; resumeLink.style.display = ''; }
    else resumeLink.style.display = 'none';
  }
}

function setDetail(id, icon, label, value, isLink) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!value) { el.style.display = 'none'; return; }
  el.style.display = '';
  el.innerHTML = `
    <div class="detail-icon">${icon}</div>
    <div>
      <div class="detail-label">${label}</div>
      <div class="detail-val">${isLink ? `<a href="${value.includes('@') ? 'mailto:' + value : value}" target="_blank" rel="noopener">${value}</a>` : escHtml(value)}</div>
    </div>`;
}

/* ── Education ─────────────────────────────────────────────── */
function renderEducation(edu) {
  const cont = document.getElementById('education-timeline');
  if (!cont) return;
  if (!edu || !edu.length) { cont.innerHTML = emptyState('🎓', 'No education entries yet'); return; }
  cont.innerHTML = edu.map((e, i) => `
    <div class="tl-item reveal d${Math.min(i + 1, 6)}">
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

/* ── Skills ─────────────────────────────────────────────────── */
function renderSkills(skills) {
  const cont = document.getElementById('skills-grid');
  if (!cont) return;
  if (!skills || !skills.length) { cont.innerHTML = emptyState('⚡', 'No skills added yet'); return; }
  cont.innerHTML = skills.map((cat, ci) => `
    <div class="skill-card reveal d${Math.min(ci + 1, 6)}">
      <div class="skill-cat">${escHtml(cat.category || 'Skills')}</div>
      ${(cat.items || []).map(item => `
        <div class="skill-row">
          <div class="skill-hd">
            <span class="skill-name">${escHtml(item.name)}</span>
            <span class="skill-pct">${item.level}%</span>
          </div>
          <div class="skill-bar">
            <div class="skill-fill" style="--lv:${item.level}%"></div>
          </div>
        </div>`).join('')}
    </div>`).join('');
}

/* ── Certificates ─────────────────────────────────────────── */
function renderCertificates(certs) {
  const cont = document.getElementById('certs-grid');
  if (!cont) return;
  if (!certs || !certs.length) { cont.innerHTML = emptyState('🏆', 'No certificates added yet'); return; }
  cont.innerHTML = certs.map((c, i) => `
    <div class="cert-card reveal d${Math.min(i + 1, 6)}">
      <div class="cert-img">
        ${c.image
          ? `<img src="${c.image}" alt="${escHtml(c.title)}">`
          : `<div class="cert-img-ph">🏅<span>certificate.jpg</span></div>`}
      </div>
      <div class="cert-body">
        <div class="cert-title">${escHtml(c.title || '')}</div>
        <div class="cert-issuer">${escHtml(c.issuer || '')}</div>
        <div class="cert-date">${escHtml(c.date || '')}</div>
        ${c.credentialUrl
          ? `<a class="cert-link" href="${c.credentialUrl}" target="_blank" rel="noopener">
               View Credential ${arrowSvg()}
             </a>`
          : ''}
      </div>
    </div>`).join('');
}

/* ── Projects ─────────────────────────────────────────────── */
function renderProjects(projects) {
  const cont = document.getElementById('projects-grid');
  const filterBar = document.getElementById('filter-bar');
  if (!cont) return;
  if (!projects || !projects.length) { cont.innerHTML = emptyState('🚀', 'No projects added yet'); return; }

  const categories = ['All', ...new Set(projects.map(p => p.category).filter(Boolean))];
  if (filterBar) {
    filterBar.innerHTML = categories.map((c, i) =>
      `<button class="f-btn${i === 0 ? ' on' : ''}" data-cat="${c}">${c}</button>`).join('');
  }

  cont.innerHTML = projects.map((p, i) => `
    <div class="proj-card reveal d${Math.min(i + 1, 6)}" data-cat="${escHtml(p.category || '')}">
      <div class="proj-img">
        ${p.image
          ? `<img src="${p.image}" alt="${escHtml(p.title)}">`
          : `<div class="proj-img-ph">💡<span>${escHtml(p.title || 'project')}</span></div>`}
        <div class="proj-overlay">
          ${p.liveUrl ? `<a class="ov-link primary" href="${p.liveUrl}" target="_blank" rel="noopener">🌐 Live Demo</a>` : ''}
          ${p.githubUrl ? `<a class="ov-link ghost" href="${p.githubUrl}" target="_blank" rel="noopener">⌥ GitHub</a>` : ''}
        </div>
      </div>
      <div class="proj-body">
        <div class="proj-cat">${escHtml(p.category || '')}</div>
        <div class="proj-title">${escHtml(p.title || '')}</div>
        <div class="proj-desc">${escHtml(p.description || '')}</div>
        <div class="proj-tags">${(p.tags || []).map(t => `<span class="proj-tag">${escHtml(t)}</span>`).join('')}</div>
      </div>
    </div>`).join('');
}

/* ── Footer ───────────────────────────────────────────────── */
function renderFooter(h) {
  const logoEl = document.getElementById('footer-logo');
  if (logoEl && h) logoEl.textContent = h.name || 'Portfolio';
  const socEl = document.getElementById('footer-social');
  if (socEl && h) socEl.innerHTML = buildSocials(h.socialLinks || {});
  const copy = document.getElementById('footer-copy');
  if (copy) copy.innerHTML = `&copy; ${new Date().getFullYear()} ${escHtml((h && h.name) || '')}. Built with ❤️ &amp; <a href="admin.html">♟</a>`;
}

/* ── Filters ──────────────────────────────────────────────── */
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

/* ── Canvas particles ─────────────────────────────────────── */
function initCanvas() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, particles, mouse = { x: -999, y: -999 };
  const N = 60, CONNECT_DIST = 130, MOUSE_DIST = 120;

  function resize() {
    w = canvas.width = canvas.offsetWidth;
    h = canvas.height = canvas.offsetHeight;
  }

  function Particle() {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.vx = (Math.random() - .5) * .4;
    this.vy = (Math.random() - .5) * .4;
    this.r = Math.random() * 1.5 + .5;
    this.alpha = Math.random() * .5 + .2;
  }

  Particle.prototype.update = function () {
    this.x += this.vx; this.y += this.vy;
    if (this.x < 0 || this.x > w) this.vx *= -1;
    if (this.y < 0 || this.y > h) this.vy *= -1;
    const dx = mouse.x - this.x, dy = mouse.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < MOUSE_DIST) {
      this.x -= dx * .015;
      this.y -= dy * .015;
    }
  };

  function draw() {
    ctx.clearRect(0, 0, w, h);
    particles.forEach(p => p.update());
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONNECT_DIST) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(139,92,246,${(1 - dist / CONNECT_DIST) * .2})`;
          ctx.lineWidth = .8;
          ctx.stroke();
        }
      }
    }
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(139,92,246,${p.alpha})`;
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }

  resize();
  particles = Array.from({ length: N }, () => new Particle());
  window.addEventListener('resize', () => { resize(); });
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });
  draw();
}

/* ── Navigation ───────────────────────────────────────────── */
function initNav() {
  const nav = document.querySelector('nav');
  const progress = document.getElementById('scroll-progress');
  const toggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const max = document.body.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (scrolled / max * 100) + '%';
    if (nav) nav.classList.toggle('scrolled', scrolled > 60);

    // active nav link
    document.querySelectorAll('section[id]').forEach(sec => {
      const top = sec.offsetTop - 100;
      const bottom = top + sec.offsetHeight;
      const link = document.querySelector(`.nav-links a[href="#${sec.id}"]`);
      if (link) link.classList.toggle('active', scrolled >= top && scrolled < bottom);
    });
  });

  if (toggle && mobileNav) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('open');
      mobileNav.classList.toggle('open');
    });
    mobileNav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        toggle.classList.remove('open');
        mobileNav.classList.remove('open');
      });
    });
  }
}

/* ── Intersection observer reveals ───────────────────────── */
function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        // skill bars
        e.target.querySelectorAll('.skill-fill').forEach(bar => bar.classList.add('go'));
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));

  // also observe skill cards
  const skillObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.querySelectorAll('.skill-fill').forEach(bar => bar.classList.add('go'));
      }
    });
  }, { threshold: 0.3 });
  document.querySelectorAll('.skill-card').forEach(el => skillObs.observe(el));
}

/* ── Custom cursor ─────────────────────────────────────────── */
function initCursor() {
  const cur = document.getElementById('cursor');
  const ring = document.getElementById('cursor-ring');
  if (!cur || !ring) return;
  let rx = 0, ry = 0;
  document.addEventListener('mousemove', e => {
    cur.style.left = e.clientX + 'px';
    cur.style.top = e.clientY + 'px';
    rx += (e.clientX - rx) * .12;
    ry += (e.clientY - ry) * .12;
    ring.style.left = rx + 'px';
    ring.style.top = ry + 'px';
  });
  setInterval(() => {
    const e = { clientX: parseFloat(ring.style.left) || 0, clientY: parseFloat(ring.style.top) || 0 };
    // keep ring lagging via interval
  }, 16);
  document.addEventListener('mousemove', e => {
    requestAnimationFrame(() => {
      rx += (e.clientX - rx) * .1;
      ry += (e.clientY - ry) * .1;
      ring.style.left = rx + 'px';
      ring.style.top = ry + 'px';
    });
  });
  document.addEventListener('mousedown', () => { cur.classList.add('click'); ring.classList.add('click'); });
  document.addEventListener('mouseup', () => { cur.classList.remove('click'); ring.classList.remove('click'); });
  document.querySelectorAll('a, button, .cert-card, .proj-card').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('hover'));
    el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
  });
}

/* ── Back to top ─────────────────────────────────────────── */
function initBackTop() {
  const btn = document.getElementById('back-top');
  if (!btn) return;
  window.addEventListener('scroll', () => btn.classList.toggle('show', window.scrollY > 400));
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ── Loader hide ─────────────────────────────────────────── */
function hideLoader() {
  setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hidden');
  }, 1500);
}

/* ── Helpers ─────────────────────────────────────────────── */
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function emptyState(icon, msg) {
  return `<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:var(--txt3)">
    <div style="font-size:2.5rem;margin-bottom:12px">${icon}</div>
    <div style="font-size:.9rem">${msg}</div>
    <a href="admin.html" style="display:inline-block;margin-top:16px;color:var(--a1);font-size:.82rem">→ Open Admin Panel</a>
  </div>`;
}

function buildSocials(sl) {
  const icons = {
    github: ['⌥', 'GitHub'],
    linkedin: ['in', 'LinkedIn'],
    twitter: ['𝕏', 'Twitter'],
    instagram: ['◻', 'Instagram'],
    email: ['✉', 'Email']
  };
  return Object.entries(icons).map(([k, [icon, label]]) => {
    if (!sl[k]) return '';
    const href = k === 'email' ? `mailto:${sl[k]}` : sl[k];
    return `<a href="${href}" target="${k === 'email' ? '_self' : '_blank'}" rel="noopener" title="${label}">${icon}</a>`;
  }).join('');
}

function arrowSvg() {
  return `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M1 6h10M6 1l5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
