const message = document.querySelector('#form-message');
const forms = document.querySelector('#auth-forms');
const accountPanel = document.querySelector('#account-panel');
const accountLink = document.querySelector('#account-link');

function showMessage(text, isError = false) {
  if (!message) return;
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

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function setHeaderUser(user) {
  if (!accountLink) return;
  accountLink.textContent = user.name;
  accountLink.href = '/account.html';
  accountLink.classList.add('signed-in');
  accountLink.setAttribute('aria-label', `Личный кабинет: ${user.name}`);
}

function setAccount(user) {
  setHeaderUser(user);
  if (!forms || !accountPanel) return;
  forms.hidden = true;
  accountPanel.hidden = false;
  accountPanel.innerHTML = `<div class="account-mark">✓</div><h3>Рады видеть, ${escapeHtml(user.name)}!</h3><p>${escapeHtml(user.email)}</p><p>Роль: ${user.role === 'ADMIN' ? 'администратор' : 'пользователь'}</p><button class="button button-dark" id="logout-button" type="button">Выйти из аккаунта <span>↗</span></button>`;
  accountPanel.querySelector('#logout-button').addEventListener('click', logout);
}

document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((item) => item.classList.toggle('active', item === tab));
  const registering = tab.dataset.mode === 'register';
  document.querySelector('#login-form').hidden = registering;
  document.querySelector('#register-form').hidden = !registering;
  showMessage('');
}));

document.querySelector('#login-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(event.currentTarget));
    await api('/api/auth/login', { method: 'POST', body: JSON.stringify(data) });
    window.location.assign('/');
  } catch (error) { showMessage(error.message, true); }
  finally { button.disabled = false; }
});

document.querySelector('#register-form')?.addEventListener('submit', async (event) => {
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
    if (accountLink) {
      accountLink.textContent = 'Войти ↗';
      accountLink.href = '/account.html';
      accountLink.classList.remove('signed-in');
      accountLink.removeAttribute('aria-label');
    }
    if (accountPanel && forms) {
      accountPanel.hidden = true;
      forms.hidden = false;
      showMessage('Вы вышли из аккаунта.');
    } else {
      window.location.assign('/');
    }
  } catch (error) { showMessage(error.message, true); }
}

api('/api/auth/me').then(setAccount).catch(() => {});

const grid = document.querySelector('#recipe-grid');
if (grid) {
  const searchInput = document.querySelector('#recipe-search');
  const categorySelect = document.querySelector('#category-filter');
  const recipeDialog = document.querySelector('#recipe-dialog');
  let recipes = [];

  function renderRecipes() {
    const query = searchInput.value.trim().toLocaleLowerCase('ru');
    const category = categorySelect.value;
    const filtered = recipes.filter((recipe) => recipe.name.toLocaleLowerCase('ru').includes(query) && (!category || recipe.category === category));
    grid.innerHTML = filtered.length ? filtered.map((recipe) => `<button class="recipe-card" type="button" data-recipe-id="${recipe.id}"><img src="${escapeHtml(recipe.imageUrl)}" alt="${escapeHtml(recipe.name)}" loading="lazy"><span class="recipe-card-body"><span class="recipe-category">${escapeHtml(recipe.category)}</span><strong>${escapeHtml(recipe.name)}</strong><span class="recipe-meta">${recipe.calories} ккал <i>·</i> ${recipe.cookingTime} мин</span><span class="recipe-description">${escapeHtml(recipe.description)}</span><span class="recipe-open">Открыть рецепт ↗</span></span></button>`).join('') : '<p class="catalog-status">Ничего не найдено. Попробуйте изменить запрос.</p>';
    grid.querySelectorAll('[data-recipe-id]').forEach((card) => card.addEventListener('click', () => openRecipe(card.dataset.recipeId)));
  }

  async function openRecipe(id) {
    try {
      const recipe = await api(`/api/recipes/${id}`);
      document.querySelector('#recipe-detail').innerHTML = `<img class="detail-image" src="${escapeHtml(recipe.imageUrl)}" alt="${escapeHtml(recipe.name)}"><div class="detail-content"><span class="recipe-category">${escapeHtml(recipe.category)}</span><h2>${escapeHtml(recipe.name)}</h2><p class="detail-description">${escapeHtml(recipe.description)}</p><div class="detail-stats"><span>◷ ${recipe.cookingTime} минут</span><span>♨ ${recipe.calories} ккал на порцию</span><span>♧ ${recipe.servings} порций</span></div><h3>Ингредиенты</h3><ul>${recipe.ingredients.split(/\r?\n/).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul><h3>Приготовление</h3><ol>${recipe.steps.split(/\r?\n/).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ol></div>`;
      recipeDialog.showModal();
    } catch (error) { grid.innerHTML = `<p class="catalog-status">${escapeHtml(error.message)}</p>`; }
  }

  searchInput.addEventListener('input', renderRecipes);
  categorySelect.addEventListener('change', renderRecipes);
  recipeDialog.querySelector('.dialog-close').addEventListener('click', () => recipeDialog.close());
  recipeDialog.addEventListener('click', (event) => { if (event.target === recipeDialog) recipeDialog.close(); });
  api('/api/recipes').then((items) => {
    recipes = items;
    [...new Set(items.map((recipe) => recipe.category))].sort((a, b) => a.localeCompare(b, 'ru')).forEach((category) => {
      const option = document.createElement('option'); option.value = category; option.textContent = category; categorySelect.append(option);
    });
    renderRecipes();
  }).catch((error) => { grid.innerHTML = `<p class="catalog-status">Не удалось загрузить рецепты: ${escapeHtml(error.message)}</p>`; });
}

