const statusMessage = document.querySelector('#admin-status');
const adminContent = document.querySelector('#admin-content');
const recipeForm = document.querySelector('#recipe-form');
const recipeList = document.querySelector('#recipe-list');
const userList = document.querySelector('#user-list');
const formTitle = document.querySelector('#recipe-form-title');
const cancelEdit = document.querySelector('#cancel-edit');
let editingId = null;
let recipes = [];

function escapeAdminHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

async function adminApi(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (['POST', 'PUT', 'DELETE'].includes(options.method)) {
    const csrfResponse = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
    if (!csrfResponse.ok) throw new Error('Сеанс завершён. Войдите снова.');
    const csrf = await csrfResponse.json();
    headers[csrf.headerName] = csrf.token;
  }
  const response = await fetch(path, { credentials: 'same-origin', ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.detail || payload.message || `Ошибка запроса (${response.status})`);
  return payload;
}

function showStatus(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.classList.toggle('error', isError);
}

function renderRecipes() {
  recipeList.innerHTML = recipes.length ? recipes.map((recipe) => `
    <article class="admin-row"><div><strong>${escapeAdminHtml(recipe.name)}</strong><small>${escapeAdminHtml(recipe.category)}</small></div>
      <div class="admin-row-actions"><button class="text-button" type="button" data-edit="${recipe.id}">Изменить</button><button class="text-button danger" type="button" data-delete="${recipe.id}">Удалить</button></div>
    </article>`).join('') : '<p>Рецептов пока нет.</p>';
  recipeList.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => editRecipe(button.dataset.edit)));
  recipeList.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', () => deleteRecipe(button.dataset.delete)));
}

async function loadRecipes() {
  recipes = await adminApi('/api/admin/recipes');
  renderRecipes();
}

async function loadUsers(query = '') {
  const users = await adminApi(`/api/admin/users?q=${encodeURIComponent(query)}`);
  userList.innerHTML = users.length ? `
    <div class="admin-user-row admin-user-head"><span>Имя</span><span>E-mail</span><span>Роль</span><span>Дата регистрации</span></div>
    ${users.map((user) => `<div class="admin-user-row"><span>${escapeAdminHtml(user.name)}</span><span>${escapeAdminHtml(user.email)}</span><span>${user.role === 'ADMIN' ? 'Администратор' : 'Пользователь'}</span><span>${new Date(user.createdAt).toLocaleDateString('ru')}</span></div>`).join('')}` : '<p>Пользователи не найдены.</p>';
}

function editRecipe(id) {
  const recipe = recipes.find((item) => String(item.id) === String(id));
  if (!recipe) return;
  editingId = recipe.id;
  for (const [key, value] of Object.entries(recipe)) {
    const field = recipeForm.elements.namedItem(key);
    if (field) field.value = value ?? '';
  }
  formTitle.textContent = `Изменить: ${recipe.name}`;
  cancelEdit.hidden = false;
  recipeForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetRecipeForm() {
  recipeForm.reset();
  editingId = null;
  formTitle.textContent = 'Добавить рецепт';
  cancelEdit.hidden = true;
}

async function deleteRecipe(id) {
  const recipe = recipes.find((item) => String(item.id) === String(id));
  if (!recipe || !window.confirm(`Удалить рецепт «${recipe.name}»?`)) return;
  try {
    await adminApi(`/api/admin/recipes/${id}`, { method: 'DELETE' });
    await loadRecipes();
    showStatus('Рецепт удалён.');
  } catch (error) { showStatus(error.message, true); }
}

recipeForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(recipeForm));
  for (const key of ['calories', 'cookingTime', 'servings']) data[key] = Number(data[key]);
  const button = recipeForm.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    await adminApi(editingId ? `/api/admin/recipes/${editingId}` : '/api/admin/recipes', {
      method: editingId ? 'PUT' : 'POST', body: JSON.stringify(data)
    });
    resetRecipeForm();
    await loadRecipes();
    showStatus('Рецепт сохранён.');
  } catch (error) { showStatus(error.message, true); }
  finally { button.disabled = false; }
});

cancelEdit.addEventListener('click', resetRecipeForm);
document.querySelector('#user-search').addEventListener('submit', async (event) => {
  event.preventDefault();
  try { await loadUsers(new FormData(event.currentTarget).get('q')); }
  catch (error) { userList.textContent = error.message; }
});

adminApi('/api/auth/me').then((user) => {
  if (user.role !== 'ADMIN') {
    showStatus('Эта страница доступна только администратору.', true);
    return;
  }
  showStatus(`Вы вошли как ${user.name}.`);
  adminContent.hidden = false;
  return Promise.all([loadRecipes(), loadUsers()]);
}).catch(() => {
  showStatus('Войдите в аккаунт администратора, чтобы открыть эту страницу.', true);
});
