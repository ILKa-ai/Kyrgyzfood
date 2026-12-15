const statusMessage = document.querySelector('#admin-status');
const adminContent = document.querySelector('#admin-content');
const recipeForm = document.querySelector('#recipe-form');
const recipeList = document.querySelector('#recipe-list');
const userList = document.querySelector('#user-list');
const formTitle = document.querySelector('#recipe-form-title');
const cancelEdit = document.querySelector('#cancel-edit');
let editingId = null;
let recipes = [];
let categories = [];
let ingredients = [];
let activeAdminId = null;
let currentUserQuery = '';
const ingredientRows = document.querySelector('#recipe-ingredient-rows');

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
  currentUserQuery = query;
  const users = await adminApi(`/api/admin/users?q=${encodeURIComponent(query)}`);
  userList.innerHTML = users.length ? `
    <div class="admin-user-row admin-user-head"><span>Имя</span><span>E-mail</span><span>Роль</span><span>Дата регистрации</span><span>Действия</span></div>
    ${users.map((user) => `<div class="admin-user-row" data-user-row="${user.id}"><span>${escapeAdminHtml(user.name)}</span><span>${escapeAdminHtml(user.email)}</span><span>${user.role === 'ADMIN' ? 'Администратор' : 'Пользователь'}</span><span>${new Date(user.createdAt).toLocaleDateString('ru')}</span><span>${user.id === activeAdminId ? '<small>Текущий аккаунт</small>' : `<button class="text-button" type="button" data-edit-user="${user.id}">Изменить</button>`}</span></div>`).join('')}` : '<p>Пользователи не найдены.</p>';
  userList.querySelectorAll('[data-edit-user]').forEach((button) => button.addEventListener('click', () => {
    const user = users.find((item) => String(item.id) === button.dataset.editUser);
    const row = button.closest('[data-user-row]');
    if (!user || !row) return;
    row.innerHTML = `<form class="admin-user-edit" data-user-edit-form>
      <label>Имя<input name="name" required minlength="2" maxlength="100" value="${escapeAdminHtml(user.name)}"></label>
      <label>E-mail<input name="email" type="email" required maxlength="254" value="${escapeAdminHtml(user.email)}"></label>
      <label>Роль<select name="role"><option value="USER" ${user.role === 'USER' ? 'selected' : ''}>Пользователь</option><option value="ADMIN" ${user.role === 'ADMIN' ? 'selected' : ''}>Администратор</option></select></label>
      <div class="admin-user-edit-actions"><button class="button button-dark" type="submit">Сохранить</button><button class="button button-light" type="button" data-cancel-user-edit>Отмена</button></div>
    </form>`;
    const form = row.querySelector('[data-user-edit-form]');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const save = form.querySelector('[type="submit"]');
      save.disabled = true;
      try {
        const data = Object.fromEntries(new FormData(form));
        await adminApi(`/api/admin/users/${user.id}`, {method:'PUT', body:JSON.stringify(data)});
        await loadUsers(currentUserQuery);
        showStatus('Данные пользователя сохранены.');
      } catch (error) { showStatus(error.message, true); save.disabled = false; }
    });
    form.querySelector('[data-cancel-user-edit]').addEventListener('click', () => loadUsers(currentUserQuery));
  }));
}

async function loadCatalog() {
  [categories, ingredients] = await Promise.all([adminApi('/api/admin/categories'), adminApi('/api/admin/ingredients')]);
  const categorySelect = document.querySelector('#recipe-category');
  const selected = categorySelect.value;
  categorySelect.innerHTML = '<option value="">Выберите категорию</option>' + categories.map((c) => `<option value="${escapeAdminHtml(c.name)}">${escapeAdminHtml(c.name)}</option>`).join('');
  if (categories.some((c) => c.name === selected)) categorySelect.value = selected;
  document.querySelector('#category-list').innerHTML = categories.length ? categories.map((c) => `<div class="admin-row"><input aria-label="Название категории" data-catalog-name="category" data-id="${c.id}" value="${escapeAdminHtml(c.name)}"><div class="admin-row-actions"><button class="text-button" data-save-catalog="category" data-id="${c.id}">Сохранить</button><button class="text-button danger" data-delete-catalog="category" data-id="${c.id}">Удалить</button></div></div>`).join('') : '<p>Категорий пока нет.</p>';
  document.querySelector('#ingredient-list').innerHTML = ingredients.length ? ingredients.map((i) => `<div class="admin-row"><input aria-label="Название ингредиента" data-catalog-name="ingredient" data-id="${i.id}" value="${escapeAdminHtml(i.name)}">
    <label>Цена, сом<input type="number" name="price" min="0" max="9999999999.99" step="0.01" required value="${i.price ?? ''}"></label>
    <label>За единицу<input name="priceUnit" required maxlength="40" list="price-units" value="${escapeAdminHtml(i.priceUnit)}"></label>
    <div class="admin-row-actions"><button class="text-button" data-save-catalog="ingredient" data-id="${i.id}">Сохранить</button><button class="text-button danger" data-delete-catalog="ingredient" data-id="${i.id}">Удалить</button></div></div>`).join('') : '<p>Ингредиентов пока нет.</p>';
  const currentRows = [...ingredientRows.querySelectorAll('[data-ingredient-row]')].map((row) => ({
    ingredientId: row.querySelector('[data-field="ingredientId"]').value,
    quantity: row.querySelector('[data-field="quantity"]').value,
    unit: row.querySelector('[data-field="unit"]').value,
    note: row.querySelector('[data-field="note"]').value
  }));
  renderIngredientRows(currentRows.length ? currentRows : [{}]);
}

function renderIngredientRows(rows) {
  ingredientRows.innerHTML = rows.map((item, index) => `
    <div class="recipe-ingredient-row" data-ingredient-row>
      <div class="recipe-ingredient-fields">
        <label>Ингредиент<select data-field="ingredientId" required><option value="">Выберите из базы</option>${ingredients.map((ingredient) => `<option value="${ingredient.id}" ${String(item.ingredientId) === String(ingredient.id) ? 'selected' : ''}>${escapeAdminHtml(ingredient.name)}</option>`).join('')}</select></label>
        <label>Количество<input data-field="quantity" type="number" min="0.001" max="999999999.999" step="0.001" inputmode="decimal" value="${escapeAdminHtml(item.quantity ?? '')}" placeholder="Например, 500"></label>
        <label>Единица<input data-field="unit" maxlength="40" value="${escapeAdminHtml(item.unit ?? '')}" placeholder="г, мл, шт."></label>
        <label>Примечание<input data-field="note" maxlength="120" value="${escapeAdminHtml(item.note ?? '')}" placeholder="По вкусу (вместо количества)"></label>
      </div>
      <button class="text-button danger" type="button" data-remove-ingredient="${index}">Убрать</button>
    </div>`).join('');
}

function validateIngredientRows() {
  const rows = [...ingredientRows.querySelectorAll('[data-ingredient-row]')];
  let valid = rows.length > 0;
  const seen = new Set();
  rows.forEach((row) => {
    const select = row.querySelector('[data-field="ingredientId"]');
    const quantity = row.querySelector('[data-field="quantity"]');
    const unit = row.querySelector('[data-field="unit"]');
    const note = row.querySelector('[data-field="note"]');
    const hasQuantity = quantity.value !== '';
    const hasNote = note.value.trim() !== '';
    select.setCustomValidity('');
    quantity.setCustomValidity('');
    if (select.value && seen.has(select.value)) select.setCustomValidity('Этот ингредиент уже добавлен в рецепт.');
    if (select.value) seen.add(select.value);
    if ((!hasQuantity && !hasNote) || (hasQuantity && hasNote) || (!hasQuantity && unit.value.trim())) {
      quantity.setCustomValidity('Укажите положительное количество с единицей или примечание вместо количества.');
    }
    if (!select.checkValidity() || !quantity.checkValidity() || !unit.checkValidity() || !note.checkValidity()) valid = false;
  });
  if (!rows.length) showStatus('Добавьте хотя бы один ингредиент.', true);
  return valid;
}

function readIngredientRows() {
  return [...ingredientRows.querySelectorAll('[data-ingredient-row]')].map((row) => {
    const quantity = row.querySelector('[data-field="quantity"]').value;
    const unit = row.querySelector('[data-field="unit"]').value.trim();
    const note = row.querySelector('[data-field="note"]').value.trim();
    return {
      ingredientId: Number(row.querySelector('[data-field="ingredientId"]').value),
      quantity: quantity ? Number(quantity) : null,
      unit: unit || null,
      note: note || null
    };
  });
}

document.querySelector('#add-recipe-ingredient').addEventListener('click', () => {
  const rows = [...ingredientRows.querySelectorAll('[data-ingredient-row]')].map((row) => ({
    ingredientId: row.querySelector('[data-field="ingredientId"]').value,
    quantity: row.querySelector('[data-field="quantity"]').value,
    unit: row.querySelector('[data-field="unit"]').value,
    note: row.querySelector('[data-field="note"]').value
  }));
  rows.push({}); renderIngredientRows(rows);
});

ingredientRows.addEventListener('click', (event) => {
  const remove = event.target.closest('[data-remove-ingredient]');
  if (!remove) return;
  const rows = [...ingredientRows.querySelectorAll('[data-ingredient-row]')].map((row) => ({
    ingredientId: row.querySelector('[data-field="ingredientId"]').value,
    quantity: row.querySelector('[data-field="quantity"]').value,
    unit: row.querySelector('[data-field="unit"]').value,
    note: row.querySelector('[data-field="note"]').value
  }));
  rows.splice(Number(remove.dataset.removeIngredient), 1); renderIngredientRows(rows);
});

ingredientRows.addEventListener('input', () => validateIngredientRows());
ingredientRows.addEventListener('change', () => validateIngredientRows());

async function submitCatalog(event, kind) {
  event.preventDefault();
  const form = event.currentTarget;
  try {
    await adminApi(`/api/admin/${kind === 'category' ? 'categories' : 'ingredients'}`, { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    form.reset(); await loadCatalog(); showStatus(kind === 'category' ? 'Категория добавлена.' : 'Ингредиент добавлен.');
  } catch (error) { showStatus(error.message, true); }
}

document.querySelector('#category-form').addEventListener('submit', (e) => submitCatalog(e, 'category'));
document.querySelector('#ingredient-form').addEventListener('submit', (e) => submitCatalog(e, 'ingredient'));
document.querySelector('#admin-content').addEventListener('click', async (event) => {
  const save = event.target.closest('[data-save-catalog]');
  const remove = event.target.closest('[data-delete-catalog]');
  try {
    if (save) {
      const kind = save.dataset.saveCatalog;
      const input = document.querySelector(`[data-catalog-name="${kind}"][data-id="${save.dataset.id}"]`);
      const payload = {name: input.value};
      if (kind === 'ingredient') {
        for (const field of save.closest('.admin-row').querySelectorAll('[name]')) {
          if (!field.reportValidity()) return;
          payload[field.name] = field.value;
        }
      }
      await adminApi(`/api/admin/${kind === 'category' ? 'categories' : 'ingredients'}/${save.dataset.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      await Promise.all([loadCatalog(), loadRecipes()]); showStatus('Изменения сохранены.');
    } else if (remove) {
      const kind = remove.dataset.deleteCatalog;
      const entry = (kind === 'category' ? categories : ingredients).find((x) => String(x.id) === remove.dataset.id);
      if (!entry || !window.confirm(`Удалить ${kind === 'category' ? 'категорию' : 'ингредиент'} «${entry.name}»?`)) return;
      await adminApi(`/api/admin/${kind === 'category' ? 'categories' : 'ingredients'}/${entry.id}`, { method: 'DELETE' });
      await loadCatalog(); showStatus('Запись удалена.');
    }
  } catch (error) { showStatus(error.message, true); }
});

function editRecipe(id) {
  const recipe = recipes.find((item) => String(item.id) === String(id));
  if (!recipe) return;
  editingId = recipe.id;
  for (const [key, value] of Object.entries(recipe)) {
    const field = recipeForm.elements.namedItem(key);
    if (field) field.value = value ?? '';
  }
  const recipeItems = recipe.ingredientItems || [];
  renderIngredientRows(recipeItems.length ? recipeItems.map((item) => ({
    ingredientId: item.ingredientId, quantity: item.quantity, unit: item.unit, note: item.note
  })) : [{}]);
  formTitle.textContent = `Изменить: ${recipe.name}`;
  cancelEdit.hidden = false;
  recipeForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetRecipeForm() {
  recipeForm.reset();
  renderIngredientRows([{}]);
  editingId = null;
  formTitle.textContent = 'Добавить рецепт';
  cancelEdit.hidden = true;
}

async function deleteRecipe(id) {
  const recipe = recipes.find((item) => String(item.id) === String(id));
  if (!recipe || !window.confirm(`Удалить рецепт «${recipe.name}»?`)) return;
  try {
    await adminApi(`/api/admin/recipes/${id}`, { method: 'DELETE' });
    await Promise.all([loadRecipes(), loadCatalog()]);
    showStatus('Рецепт удалён.');
  } catch (error) { showStatus(error.message, true); }
}

recipeForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!validateIngredientRows()) { recipeForm.reportValidity(); return; }
  const data = Object.fromEntries(new FormData(recipeForm));
  for (const key of ['calories', 'cookingTime', 'servings']) data[key] = Number(data[key]);
  data.ingredientItems = readIngredientRows();
  const button = recipeForm.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    await adminApi(editingId ? `/api/admin/recipes/${editingId}` : '/api/admin/recipes', {
      method: editingId ? 'PUT' : 'POST', body: JSON.stringify(data)
    });
    resetRecipeForm();
    await Promise.all([loadRecipes(), loadCatalog()]);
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
  activeAdminId = user.id;
  showStatus(`Вы вошли как ${user.name}.`);
  adminContent.hidden = false;
  return Promise.all([loadRecipes(), loadUsers(), loadCatalog()]);
}).catch(() => {
  showStatus('Войдите в аккаунт администратора, чтобы открыть эту страницу.', true);
});
