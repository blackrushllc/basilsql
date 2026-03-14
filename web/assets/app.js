/**
 * app.js - Shared utilities for BasilSQL
 */

const BASILSQL_APP_CONFIG = {
  storageKeyTheme: 'basilsql.theme',
  storageKeyToken: 'localStorage.authToken',
  storageKeyWorkspace: 'basilsql.workspace.v1',
  storageKeyQuickReports: 'basilsql.quickReports.v1',
  storageKeyRecentPrompts: 'basilsql.recentPrompts.v1',
  storageKeyAiModel: 'basilsql.aiModel.v1'
};

// --- Theme Management ---
function getTheme() {
  return localStorage.getItem(BASILSQL_APP_CONFIG.storageKeyTheme) || (window.BASILSQL_CONFIG && window.BASILSQL_CONFIG.defaultTheme) || 'dark';
}

function initBranding() {
  if (!window.BASILSQL_CONFIG) return;
  const cfg = window.BASILSQL_CONFIG;
  
  // Update document title if applicable
  const pageTitle = document.getElementById('pageTitle');
  if (pageTitle) {
      pageTitle.textContent = `${cfg.appName} — Dashboard`;
  }
  
  // Update brand mark and title
  const brandMark = document.querySelector('.brand-mark');
  const brandTitle = document.querySelector('.brand-title');
  const brandNameH1 = document.querySelector('.brand-name h1');
  
  if (brandMark) brandMark.textContent = cfg.appLogoMark;
  if (brandTitle) brandTitle.textContent = cfg.appLogoTitle;
  if (brandNameH1) brandNameH1.textContent = cfg.appName;
  
  // Update default model badge if present
  const modelDisplay = document.getElementById('currentModelDisplay');
  if (modelDisplay && !storage.get(BASILSQL_APP_CONFIG.storageKeyAiModel)) {
      modelDisplay.textContent = cfg.defaultAiModel;
  }
  
  // Return to app link
  const returnLink = document.getElementById('returnToApp');
  if (returnLink && cfg.returnToAppUrl) {
      returnLink.addEventListener('click', () => {
          window.location.href = cfg.returnToAppUrl;
      });
  }
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(BASILSQL_APP_CONFIG.storageKeyTheme, theme);
  showToast(`Theme: ${theme.charAt(0).toUpperCase() + theme.slice(1)}`);
}

function initTheme() {
  const theme = getTheme();
  document.documentElement.setAttribute('data-theme', theme);
}

function toggleTheme() {
  const current = getTheme();
  setTheme(current === 'dark' ? 'light' : 'dark');
}

// --- Toast Notification ---
function showToast(message, duration = 3000) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// --- Storage Utils ---
const storage = {
  get(key, fallback = null) {
    const val = localStorage.getItem(key);
    if (!val) return fallback;
    try { return JSON.parse(val); } catch(e) { return val; }
  },
  set(key, val) {
    localStorage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val));
  },
  remove(key) {
    localStorage.removeItem(key);
  }
};

// --- Fetch Wrapper ---
async function appFetch(url, options = {}) {
  const isDebug = (window.BASILSQL_CONFIG && window.BASILSQL_CONFIG.showMockDataInDebug);
  
  // Intercept for mock-api if debug enabled
  if (isDebug && window.mockApi && window.mockApi.shouldIntercept(url)) {
    return window.mockApi.handle(url, options);
  }

  const token = localStorage.getItem(BASILSQL_APP_CONFIG.storageKeyToken);
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Real fetch (for future)
  const response = await fetch(url, {
    ...options,
    headers: headers
  });

  if (response.status === 401) {
    storage.remove(BASILSQL_APP_CONFIG.storageKeyToken);
    // Redirect to login if not already there
    if (!window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
        window.location.href = 'index.html';
    }
  }

  return response.json();
}

// --- UI Helpers ---
function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString.replace(' ', 'T')); // Some older browsers need the T
  if (isNaN(date.getTime())) return dateString; // Fallback if invalid
  
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return Math.floor(diffInSeconds / 60) + 'm ago';
  if (diffInSeconds < 86400) return Math.floor(diffInSeconds / 3600) + 'h ago';
  if (diffInSeconds < 172800) return 'yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function el(id) { return document.getElementById(id); }

function on(id, event, handler) {
  const element = typeof id === 'string' ? el(id) : id;
  if (element) element.addEventListener(event, handler);
}

// Global Init
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initBranding();
  on('themeToggle', 'click', toggleTheme);
});
