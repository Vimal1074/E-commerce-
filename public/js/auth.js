document.addEventListener('DOMContentLoaded', async () => {
  const { renderChrome, syncAuthUser, setStoredUser, showToast } = window.StoreState;

  renderChrome('auth');
  const existingUser = await syncAuthUser();
  const params = new URLSearchParams(window.location.search);
  const redirectTarget = params.get('redirect') || '/index.html';

  if (existingUser) {
    window.location.href = redirectTarget;
    return;
  }

  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const errorBox = document.getElementById('auth-error');

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.add('show');
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.remove('show');
  }

  function switchTab(mode) {
    clearError();
    if (mode === 'register') {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      registerForm.style.display = 'block';
      loginForm.style.display = 'none';
    } else {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
    }
  }

  if (params.get('mode') === 'register') {
    switchTab('register');
  }

  tabLogin.addEventListener('click', () => switchTab('login'));
  tabRegister.addEventListener('click', () => switchTab('register'));

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    const btn = document.getElementById('login-submit');
    btn.disabled = true;
    btn.textContent = 'Signing in...';

    try {
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const data = await window.StoreAPI.login({ email, password });
      window.StoreAPI.setAuthToken(data.token);
      setStoredUser(data.user);
      showToast(`Welcome back, ${data.user.name}!`, 'success');
      window.location.href = redirectTarget;
    } catch (err) {
      showError(err.details ? err.details.join(' ') : err.message);
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    const btn = document.getElementById('register-submit');
    btn.disabled = true;
    btn.textContent = 'Creating account...';

    try {
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;
      const data = await window.StoreAPI.register({ name, email, password });
      window.StoreAPI.setAuthToken(data.token);
      setStoredUser(data.user);
      showToast('Account created! Welcome to CodeAlpha Store.', 'success');
      window.location.href = redirectTarget;
    } catch (err) {
      showError(err.details ? err.details.join(' ') : err.message);
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });
});
