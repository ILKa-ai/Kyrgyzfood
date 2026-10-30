const message = document.querySelector('#form-message');
const forms = document.querySelector('#auth-forms');
const accountPanel = document.querySelector('#account-panel');

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle('error', isError);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.detail || payload.message || 'Не удалось выполнить запрос. Попробуйте ещё раз.');
  return payload;
}

function setAccount(user) {
  forms.hidden = true;
  accountPanel.hidden = false;
  accountPanel.innerHTML = `<div class="account-mark">✓</div><h3>Рады видеть, ${escapeHtml(user.name)}!</h3><p>${escapeHtml(user.email)}</p><p>Роль: ${user.role === 'ADMIN' ? 'администратор' : 'пользователь'}</p><button class="button button-dark" id="logout-button" type="button">Выйти из аккаунта <span>↗</span></button>`;
  accountPanel.querySelector('#logout-button').addEventListener('click', logout);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((item) => item.classList.toggle('active', item === tab));
  const registering = tab.dataset.mode === 'register';
  document.querySelector('#login-form').hidden = registering;
  document.querySelector('#register-form').hidden = !registering;
  showMessage('');
}));

document.querySelector('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setAccount(await api('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }));
  } catch (error) { showMessage(error.message, true); }
  finally { button.disabled = false; }
});

document.querySelector('#register-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(form));
    await api('/api/auth/register', { method: 'POST', body: JSON.stringify(data) });
    form.reset();
    document.querySelector('[data-mode="login"]').click();
    showMessage('Аккаунт создан. Теперь войдите, используя свой e-mail и пароль.');
  } catch (error) { showMessage(error.message, true); }
  finally { button.disabled = false; }
});

async function logout() {
  try {
    const csrf = await api('/api/auth/csrf');
    await api('/api/auth/logout', { method: 'POST', headers: { [csrf.headerName]: csrf.token } });
    accountPanel.hidden = true;
    forms.hidden = false;
    showMessage('Вы вышли из аккаунта.');
  } catch (error) { showMessage(error.message, true); }
}

api('/api/auth/me').then(setAccount).catch(() => {});

