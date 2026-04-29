/* =========================================================
   BookVault — auth.js
   Handles: Register, Login, Logout, Session, Validation
   Storage: localStorage (simulated user database)
========================================================= */

const BV = {
  SESSION_KEY: 'bv_current_user',
  API_URL: 'http://localhost:5000/api',
  
  /* ── Authenticated Fetch ──────────────── */
  async fetchWithAuth(endpoint, options = {}) {
    const token = localStorage.getItem('bv_token');
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${this.API_URL}${endpoint}`, {
      ...options,
      headers
    });
    
    if (response.status === 401 || response.status === 403) {
      this.logout();
      window.location.href = 'login.html';
      return;
    }
    
    return response;
  },

  /* ── Session ─────────────────────────── */
  getSession() {
    try { return JSON.parse(localStorage.getItem(this.SESSION_KEY)); }
    catch { return null; }
  },

  setSession(user, token) {
    const safe = { id: user.id, name: user.name, email: user.email };
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(safe));
    if (token) localStorage.setItem('bv_token', token);
  },

  clearSession() {
    localStorage.removeItem(this.SESSION_KEY);
    localStorage.removeItem('bv_token');
  },

  isLoggedIn() {
    return !!this.getSession();
  },

  /* ── Register ────────────────────────── */
  async register({ firstName, lastName, email, password }) {
    try {
      const response = await fetch(`${this.API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email, password })
      });
      const data = await response.json();
      if (response.ok) {
        this.setSession(data.user, data.token);
        return { ok: true, user: data.user };
      } else {
        return { ok: false, error: data.error || 'Registration failed.' };
      }
    } catch (err) {
      return { ok: false, error: 'Connection error. Is the server running?' };
    }
  },

  /* ── Login ───────────────────────────── */
  async login({ email, password, remember }) {
    try {
      const response = await fetch(`${this.API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      if (response.ok) {
        this.setSession(data.user, data.token);
        if (remember) {
          localStorage.setItem('bv_remember_email', email);
        } else {
          localStorage.removeItem('bv_remember_email');
        }
        return { ok: true, user: data.user };
      } else {
        return { ok: false, error: data.error || 'Login failed.' };
      }
    } catch (err) {
      return { ok: false, error: 'Connection error. Is the server running?' };
    }
  },

  /* ── Logout ──────────────────────────── */
  logout() {
    this.clearSession();
  },

  /* ── Validation ──────────────────────── */
  validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  validatePassword(pw) {
    return {
      length:  pw.length >= 8,
      upper:   /[A-Z]/.test(pw),
      lower:   /[a-z]/.test(pw),
      number:  /\d/.test(pw),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(pw),
      score() {
        return [this.length, this.upper, this.lower, this.number, this.special]
          .filter(Boolean).length;
      }
    };
  }
};

/* =========================================================
   LOGIN PAGE LOGIC
========================================================= */
if (document.getElementById('login-form')) {
  const form         = document.getElementById('login-form');
  const emailInput   = document.getElementById('login-email');
  const pwInput      = document.getElementById('login-password');
  const pwToggle     = document.getElementById('pw-toggle');
  const rememberChk  = document.getElementById('remember-me');
  const submitBtn    = document.getElementById('btn-login');
  const alertBox     = document.getElementById('login-alert');

  // Redirect if already logged in
  if (BV.isLoggedIn()) {
    window.location.href = 'dashboard.html';
  }

  // Pre-fill remembered email
  const remembered = localStorage.getItem('bv_remember_email');
  if (remembered) {
    emailInput.value = remembered;
    rememberChk.checked = true;
  }

  // Password visibility toggle
  pwToggle.addEventListener('click', () => {
    const isText = pwInput.type === 'text';
    pwInput.type = isText ? 'password' : 'text';
    pwToggle.textContent = isText ? '👁️' : '🙈';
  });

  // Show alert
  function showAlert(msg, type = 'error') {
    alertBox.textContent = '';
    alertBox.className = `auth-alert show ${type}`;
    alertBox.innerHTML = `<span class="alert-icon">${type === 'error' ? '⚠️' : '✅'}</span><span>${msg}</span>`;
  }

  // Clear field error
  function clearError(input) {
    input.classList.remove('error-field');
    const err = input.closest('.field')?.querySelector('.field-error');
    if (err) err.classList.remove('show');
  }

  function setError(input, msg) {
    input.classList.add('error-field');
    const err = input.closest('.field')?.querySelector('.field-error');
    if (err) { err.textContent = msg; err.classList.add('show'); }
  }

  [emailInput, pwInput].forEach(el => el.addEventListener('input', () => clearError(el)));

  // Form submit
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;

    const email    = emailInput.value.trim();
    const password = pwInput.value;

    if (!email) {
      setError(emailInput, 'Email is required.'); valid = false;
    } else if (!BV.validateEmail(email)) {
      setError(emailInput, 'Enter a valid email address.'); valid = false;
    }

    if (!password) {
      setError(pwInput, 'Password is required.'); valid = false;
    }

    if (!valid) return;

    // Show loading state
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    // Call Login API
    (async () => {
      const result = await BV.login({ email, password, remember: rememberChk.checked });

      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;

      if (result.ok) {
        showAlert('Login successful! Redirecting…', 'success');
        submitBtn.textContent = '✅ Welcome back!';
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 800);
      } else {
        showAlert(result.error);
        pwInput.value = '';
        pwInput.focus();
      }
    })();
  });
}

/* =========================================================
   REGISTER PAGE LOGIC
========================================================= */
if (document.getElementById('register-form')) {
  const form        = document.getElementById('register-form');
  const firstInput  = document.getElementById('reg-firstname');
  const lastInput   = document.getElementById('reg-lastname');
  const emailInput  = document.getElementById('reg-email');
  const pwInput     = document.getElementById('reg-password');
  const cpwInput    = document.getElementById('reg-confirm-pw');
  const pwToggle    = document.getElementById('reg-pw-toggle');
  const cpwToggle   = document.getElementById('reg-cpw-toggle');
  const strengthBar = document.getElementById('strength-bar');
  const strengthLbl = document.getElementById('strength-label');
  const submitBtn   = document.getElementById('btn-register');
  const alertBox    = document.getElementById('reg-alert');

  // Redirect if already logged in
  if (BV.isLoggedIn()) {
    window.location.href = 'dashboard.html';
  }

  // Password toggles
  pwToggle.addEventListener('click', () => {
    const isText = pwInput.type === 'text';
    pwInput.type = isText ? 'password' : 'text';
    pwToggle.textContent = isText ? '👁️' : '🙈';
  });
  cpwToggle.addEventListener('click', () => {
    const isText = cpwInput.type === 'text';
    cpwInput.type = isText ? 'password' : 'text';
    cpwToggle.textContent = isText ? '👁️' : '🙈';
  });

  // Password strength
  const strengthLabels  = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors  = ['', '#EF4444', '#F97316', '#F59E0B', '#10B981'];

  pwInput.addEventListener('input', () => {
    const score = BV.validatePassword(pwInput.value).score();
    strengthBar.className = `strength-bar strength-${score}`;
    strengthLbl.textContent = pwInput.value ? strengthLabels[score] || 'Weak' : '';
    strengthLbl.style.color = strengthColors[score] || '';
  });

  // Field helpers
  function showAlert(msg, type = 'error') {
    alertBox.className = `auth-alert show ${type}`;
    alertBox.innerHTML = `<span class="alert-icon">${type === 'error' ? '⚠️' : '✅'}</span><span>${msg}</span>`;
  }

  function setError(input, msg) {
    input.classList.add('error-field');
    const err = input.closest('.field')?.querySelector('.field-error');
    if (err) { err.textContent = msg; err.classList.add('show'); }
  }

  function clearError(input) {
    input.classList.remove('error-field');
    const err = input.closest('.field')?.querySelector('.field-error');
    if (err) err.classList.remove('show');
  }

  [firstInput, lastInput, emailInput, pwInput, cpwInput].forEach(
    el => el.addEventListener('input', () => clearError(el))
  );

  // Form submit
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;

    const firstName = firstInput.value.trim();
    const lastName  = lastInput.value.trim();
    const email     = emailInput.value.trim();
    const password  = pwInput.value;
    const confirm   = cpwInput.value;

    if (!firstName) { setError(firstInput, 'First name is required.'); valid = false; }
    if (!lastName)  { setError(lastInput,  'Last name is required.');  valid = false; }
    if (!email) {
      setError(emailInput, 'Email is required.'); valid = false;
    } else if (!BV.validateEmail(email)) {
      setError(emailInput, 'Enter a valid email address.'); valid = false;
    }
    const pw = BV.validatePassword(password);
    if (!password) {
      setError(pwInput, 'Password is required.'); valid = false;
    } else if (!pw.length) {
      setError(pwInput, 'Password must be at least 8 characters.'); valid = false;
    } else if (pw.score() < 2) {
      setError(pwInput, 'Password is too weak. Add numbers or symbols.'); valid = false;
    }
    if (!confirm) {
      setError(cpwInput, 'Please confirm your password.'); valid = false;
    } else if (password !== confirm) {
      setError(cpwInput, 'Passwords do not match.'); valid = false;
    }

    if (!valid) return;

    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    (async () => {
      const result = await BV.register({ firstName, lastName, email, password });

      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;

      if (result.ok) {
        showAlert('Account created! Taking you to your library…', 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 900);
      } else {
        showAlert(result.error);
        submitBtn.disabled = false;
      }
    })();
  });
}

/* =========================================================
   FORGOT PASSWORD PAGE LOGIC
 ========================================================= */
if (document.getElementById('forgot-form')) {
  const form      = document.getElementById('forgot-form');
  const emailInput = document.getElementById('forgot-email');
  const submitBtn  = document.getElementById('btn-forgot');
  const alertBox   = document.getElementById('forgot-alert');

  function showAlert(msg, type = 'error') {
    alertBox.className = `auth-alert show ${type}`;
    alertBox.innerHTML = `<span class="alert-icon">${type === 'error' ? '⚠️' : '✅'}</span><span>${msg}</span>`;
  }

  function setError(input, msg) {
    input.classList.add('error-field');
    const err = input.closest('.field')?.querySelector('.field-error');
    if (err) { err.textContent = msg; err.classList.add('show'); }
  }

  function clearError(input) {
    input.classList.remove('error-field');
    const err = input.closest('.field')?.querySelector('.field-error');
    if (err) err.classList.remove('show');
  }

  emailInput.addEventListener('input', () => clearError(emailInput));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();

    if (!email) {
      setError(emailInput, 'Email is required.');
      return;
    } else if (!BV.validateEmail(email)) {
      setError(emailInput, 'Enter a valid email address.');
      return;
    }

    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
      // Check if user exists first
      const checkResponse = await fetch(`${BV.API_URL}/auth/check-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      if (!checkResponse.ok) {
        // For security, we usually say "If an account exists..."
        showAlert('If an account exists for this email, you will receive a code shortly.', 'success');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
        return;
      }

      // Generate a 6-digit code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store code temporarily in sessionStorage for verification on next page
      sessionStorage.setItem('bv_reset_email', email);
      sessionStorage.setItem('bv_reset_code', code);

      const response = await fetch(`${BV.API_URL}/send-reset-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });

      if (response.ok) {
        showAlert('Reset code sent! Redirecting…', 'success');
        setTimeout(() => {
          window.location.href = 'reset-password.html';
        }, 1500);
      } else {
        showAlert('Failed to send email. Please try again later.');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
      }
    } catch (err) {
      console.error(err);
      showAlert('Connection error. Is the backend server running?');
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  });
}

/* =========================================================
   RESET PASSWORD PAGE LOGIC
 ========================================================= */
if (document.getElementById('reset-form')) {
  const form         = document.getElementById('reset-form');
  const codeInputs   = document.querySelectorAll('.code-input');
  const pwInput      = document.getElementById('reset-password');
  const cpwInput     = document.getElementById('reset-confirm-pw');
  const pwToggle     = document.getElementById('reset-pw-toggle');
  const strengthBar  = document.getElementById('strength-bar');
  const strengthLbl  = document.getElementById('strength-label');
  const submitBtn    = document.getElementById('btn-reset');
  const alertBox     = document.getElementById('reset-alert');

  const resetEmail = sessionStorage.getItem('bv_reset_email');
  const actualCode = sessionStorage.getItem('bv_reset_code');

  if (!resetEmail || !actualCode) {
    window.location.href = 'forgot-password.html';
  }

  // Handle code inputs auto-focus
  codeInputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      if (e.target.value && idx < codeInputs.length - 1) {
        codeInputs[idx + 1].focus();
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && idx > 0) {
        codeInputs[idx - 1].focus();
      }
    });
  });

  // Password visibility toggle
  pwToggle.addEventListener('click', () => {
    const isText = pwInput.type === 'text';
    pwInput.type = isText ? 'password' : 'text';
    pwToggle.textContent = isText ? '👁️' : '🙈';
  });

  // Password strength
  const strengthLabels  = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors  = ['', '#EF4444', '#F97316', '#F59E0B', '#10B981'];

  pwInput.addEventListener('input', () => {
    const score = BV.validatePassword(pwInput.value).score();
    strengthBar.className = `strength-bar strength-${score}`;
    strengthLbl.textContent = pwInput.value ? strengthLabels[score] || 'Weak' : '';
    strengthLbl.style.color = strengthColors[score] || '';
  });

  function showAlert(msg, type = 'error') {
    alertBox.className = `auth-alert show ${type}`;
    alertBox.innerHTML = `<span class="alert-icon">${type === 'error' ? '⚠️' : '✅'}</span><span>${msg}</span>`;
  }

  function setError(input, msg) {
    input.classList.add('error-field');
    const err = input.closest('.field')?.querySelector('.field-error');
    if (err) { err.textContent = msg; err.classList.add('show'); }
  }

  function clearError(input) {
    input.classList.remove('error-field');
    const err = input.closest('.field')?.querySelector('.field-error');
    if (err) err.classList.remove('show');
  }

  [pwInput, cpwInput].forEach(el => el.addEventListener('input', () => clearError(el)));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const enteredCode = Array.from(codeInputs).map(i => i.value).join('');
    const newPassword = pwInput.value;
    const confirm     = cpwInput.value;

    if (enteredCode !== actualCode) {
      showAlert('Incorrect verification code.');
      return;
    }

    let valid = true;
    const pw = BV.validatePassword(newPassword);
    if (!newPassword) {
      setError(pwInput, 'Password is required.'); valid = false;
    } else if (!pw.length) {
      setError(pwInput, 'Password must be at least 8 characters.'); valid = false;
    } else if (pw.score() < 2) {
      setError(pwInput, 'Password is too weak.'); valid = false;
    }

    if (newPassword !== confirm) {
      setError(cpwInput, 'Passwords do not match.'); valid = false;
    }

    if (!valid) return;

    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    (async () => {
      try {
        const response = await fetch(`${BV.API_URL}/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: resetEmail, newPassword })
        });

        const data = await response.json();

        if (response.ok) {
          sessionStorage.removeItem('bv_reset_email');
          sessionStorage.removeItem('bv_reset_code');

          showAlert('Password reset successful! Redirecting to login…', 'success');
          setTimeout(() => {
            window.location.href = 'login.html';
          }, 1500);
        } else {
          showAlert(data.error || 'Failed to reset password.');
          submitBtn.classList.remove('loading');
          submitBtn.disabled = false;
        }
      } catch (err) {
        showAlert('Connection error. Is the server running?');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
      }
    })();
  });
}
