/**
 * login.js - Handles prototype login behavior
 */

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = el('loginForm');
  const loginError = el('loginError');

  // Check for auto-login parameter 'u'
  const urlParams = new URLSearchParams(window.location.search);
  const u = urlParams.get('u');
  if (u) {
    const title = document.querySelector('.login-card h2');
    if (title) title.textContent = 'Logging in...';
    if (loginForm) loginForm.classList.add('hidden');
    autoLogin(u);
  }

  async function autoLogin(uid) {
    loginError.classList.add('hidden');
    try {
      const response = await fetch(`api/login.basil?u=${uid}`);
      const data = await response.json();

      if (data.ok) {
        storage.set('localStorage.authToken', data.token);
        storage.set('localStorage.username', data.username);
        window.location.href = 'dashboard.html';
      } else {
        loginError.textContent = data.error || 'Auto-login failed.';
        loginError.classList.remove('hidden');
        if (loginForm) loginForm.classList.remove('hidden');
        const title = document.querySelector('.login-card h2');
        if (title) title.textContent = 'Sign in';
      }
    } catch (err) {
      console.error('Auto-login error:', err);
      loginError.textContent = 'Auto-login service unavailable.';
      loginError.classList.remove('hidden');
      if (loginForm) loginForm.classList.remove('hidden');
      const title = document.querySelector('.login-card h2');
      if (title) title.textContent = 'Sign in';
    }
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginError.classList.add('hidden');

      const user = el('username').value;
      const pass = el('password').value;

      try {
        const response = await fetch('api/login.basil', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ username: user, password: pass })
        });

        const data = await response.json();

        if (data.ok) {
          storage.set('localStorage.authToken', data.token);
          storage.set('localStorage.username', data.username);
          window.location.href = 'dashboard.html';
        } else {
          loginError.textContent = data.error || 'Invalid email or password.';
          loginError.classList.remove('hidden');
        }
      } catch (err) {
        console.error('Login error:', err);
        loginError.textContent = 'Authentication service unavailable.';
        loginError.classList.remove('hidden');
      }
    });
  }
});
