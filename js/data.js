/* Data management layer — reads from portfolio.json, writes to localStorage */
const DataManager = (() => {
  const STORAGE_KEY = 'portfolio_data';
  const PASS_KEY = 'portfolio_admin_pass';
  let _cache = null;

  async function loadDefaults() {
    try {
      const res = await fetch('./data/portfolio.json');
      if (!res.ok) throw new Error('fetch failed');
      return await res.json();
    } catch {
      return getFallback();
    }
  }

  function getFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function saveToStorage(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      _cache = data;
      return true;
    } catch (e) {
      console.warn('localStorage save failed:', e);
      return false;
    }
  }

  async function load() {
    if (_cache) return _cache;
    const defaults = await loadDefaults();
    const stored = getFromStorage();
    _cache = stored || defaults;
    return _cache;
  }

  function save(data) {
    _cache = data;
    return saveToStorage(data);
  }

  function reset() {
    localStorage.removeItem(STORAGE_KEY);
    _cache = null;
  }

  function exportJSON() {
    return JSON.stringify(_cache || {}, null, 2);
  }

  function importJSON(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      save(data);
      return { ok: true, data };
    } catch {
      return { ok: false, error: 'Invalid JSON' };
    }
  }

  const DEFAULT_PASS = 'Spectre';

  function getPassword() {
    let p = localStorage.getItem(PASS_KEY);
    if (!p) { p = DEFAULT_PASS; localStorage.setItem(PASS_KEY, p); }
    return p;
  }

  function setPassword(pass) {
    localStorage.setItem(PASS_KEY, pass);
  }

  function checkPassword(pass) {
    return getPassword() === pass;
  }

  function generateId(prefix = 'item') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  return { load, save, reset, exportJSON, importJSON, getPassword, setPassword, checkPassword, generateId };
})();

function getFallback() {
  return {
    hero: { name: 'Your Name', title: 'Creative Developer', subtitle: 'Building digital experiences.', profileImage: '', socialLinks: { github: '', linkedin: '', twitter: '', instagram: '', email: '' } },
    about: { bio: 'Your bio goes here.', phone: '', location: '', website: '', resumeUrl: '' },
    education: [],
    skills: [],
    certificates: [],
    projects: [],
    settings: { accentColor1: '#8b5cf6', accentColor2: '#06b6d4', siteTitle: 'My Portfolio' }
  };
}
