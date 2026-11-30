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
  const method = (options.method || 'GET').toUpperCase();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && !path.startsWith('/api/auth/')) {
    const csrf = await fetch('/api/auth/csrf', { credentials: 'same-origin' }).then((response) => response.ok ? response.json() : null);
    if (csrf) headers[csrf.headerName] = csrf.token;
  }
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers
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
  const topActions = accountLink.parentElement;
  let adminLink = topActions.querySelector('#admin-panel-link');
  if (user.role === 'ADMIN' && !adminLink) {
    adminLink = document.createElement('a');
    adminLink.id = 'admin-panel-link';
    adminLink.className = 'top-cta';
    adminLink.href = '/admin.html';
    adminLink.textContent = 'Админ-панель ↗';
    topActions.insertBefore(adminLink, accountLink);
  } else if (user.role !== 'ADMIN' && adminLink) {
    adminLink.remove();
  }
}

function setAccount(user) {
  setHeaderUser(user);
  if (!forms || !accountPanel) return;
  forms.hidden = true;
  accountPanel.hidden = false;
  document.querySelector('.auth-section')?.classList.add('account-signed-in');
  accountPanel.innerHTML = `<div class="account-welcome"><div><div class="eyebrow"><span></span> ЛИЧНЫЙ КАБИНЕТ</div><h2>Рады видеть, <em>${escapeHtml(user.name)}</em></h2><p>${escapeHtml(user.email)} · ${user.role === 'ADMIN' ? 'администратор' : 'пользователь'}</p></div><button class="button button-light" id="logout-button" type="button">Выйти</button></div>
    <div class="nutrition-layout"><section class="nutrition-card"><h3>Ваши параметры</h3><p class="nutrition-help">Заполните данные для расчёта нормы и персональных рекомендаций.</p>
    <form id="nutrition-form" class="nutrition-form">
      <label>Пол<select name="gender" required><option value="FEMALE">Женский</option><option value="MALE">Мужской</option></select></label>
      <label>Возраст, лет<input name="age" type="number" min="18" max="80" required></label><label>Рост, см<input name="heightCm" type="number" min="100" max="250" required></label><label>Вес, кг<input name="weightKg" type="number" min="30" max="300" step="0.1" required></label>
      <label class="wide">Активность<select name="activityLevel"><option value="LOW">Минимальная — сидячий образ жизни</option><option value="LIGHT">Низкая — тренировки 1–3 раза в неделю</option><option value="MODERATE">Средняя — тренировки 3–5 раз в неделю</option><option value="HIGH">Высокая — тренировки 6–7 раз в неделю</option><option value="VERY_HIGH">Очень высокая — тяжёлый труд или две тренировки в день</option></select></label>
      <label class="wide">Цель питания<select name="nutritionGoal"><option value="LOSE">Похудение</option><option value="MAINTAIN">Поддержание веса</option><option value="GAIN">Набор веса</option></select></label>
      <label class="wide">Любимые категории (через запятую)<input name="preferredCategories" placeholder="Например: первые блюда, выпечка"></label>
      <label class="wide">Исключить ингредиенты (через запятую)<input name="excludedIngredients" placeholder="Например: баранина, лук"></label>
      <label class="wide">Максимальное время приготовления, мин<input name="maxCookingTime" type="number" min="1" max="600" placeholder="Без ограничения"></label>
      <div class="nutrition-actions wide"><button class="button button-dark" type="submit">Сохранить параметры</button><button class="button button-light" id="calculate-button" type="button">Рассчитать ИМТ и калории</button></div>
      <p id="nutrition-message" class="form-message wide" aria-live="polite"></p>
    </form></section><section class="nutrition-card"><h3>Последний расчёт</h3><div id="calculation-result" class="calculation-result"><p>Заполните параметры и нажмите «Рассчитать ИМТ и калории».</p></div><p class="medical-note">Расчёты носят ознакомительный характер и не являются медицинской рекомендацией. При наличии заболеваний или особых диет проконсультируйтесь с врачом.</p>
    <div class="recommendations-cta"><div><strong>Подобрать блюда для вас</strong><p>Рекомендации учитывают вашу цель, калорийность и ограничения.</p></div><div class="account-nutrition-links"><a class="button button-dark" href="/recommendations.html">Мои рекомендации <span>↗</span></a><a class="button button-light" href="/meal-plan.html">Рацион на неделю <span>↗</span></a></div></div></section></div>
    <button class="button button-light logout-bottom" id="logout-bottom" type="button">Выйти из аккаунта</button>`;
  accountPanel.querySelector('#logout-button').addEventListener('click', logout);
  accountPanel.querySelector('#logout-bottom').addEventListener('click', logout);
  const form = accountPanel.querySelector('#nutrition-form');
  const fields = ['gender','age','heightCm','weightKg','activityLevel','nutritionGoal','preferredCategories','excludedIngredients','maxCookingTime'];
  fields.forEach((key) => { if (user[key] !== null && user[key] !== undefined) form.elements[key].value = user[key]; });
  if (user.lastCalculation) renderCalculation(user.lastCalculation);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try { const body = Object.fromEntries(new FormData(form)); ['age','heightCm','maxCookingTime'].forEach(k => body[k] = body[k] ? Number(body[k]) : null); body.weightKg = body.weightKg ? Number(body.weightKg) : null; await api('/api/user/profile', { method: 'PUT', body: JSON.stringify(body) }); setNutritionMessage('Параметры сохранены.'); }
    catch (error) { setNutritionMessage(error.message, true); }
  });
  accountPanel.querySelector('#calculate-button').addEventListener('click', async () => {
    try { const body = Object.fromEntries(new FormData(form)); ['age','heightCm'].forEach(k => body[k] = Number(body[k])); body.weightKg = Number(body.weightKg); const updated = await api('/api/user/calculate', { method: 'POST', body: JSON.stringify(body) }); Object.assign(user, updated); fields.forEach(k => { if (updated[k] !== null && updated[k] !== undefined) form.elements[k].value = updated[k]; }); renderCalculation(updated.lastCalculation); setNutritionMessage('Расчёт сохранён в личном кабинете.'); }
    catch (error) { setNutritionMessage(error.message, true); }
  });
}

function setNutritionMessage(text, isError = false) { const node = document.querySelector('#nutrition-message'); if (node) { node.textContent = text; node.classList.toggle('error', isError); } }
function renderCalculation(result) {
  const node = document.querySelector('#calculation-result'); if (!node || !result) return;
  const goalNames = { LOSE: 'похудение', MAINTAIN: 'поддержание веса', GAIN: 'набор веса' };
  node.innerHTML = `<div class="result-bmi"><strong>${result.bmi}</strong><span>ИМТ · ${escapeHtml(result.bmiCategory)}</span></div><dl><div><dt>Базовый обмен</dt><dd>${result.basalMetabolism} ккал</dd></div><div><dt>Поддержание текущего веса</dt><dd>${result.dailyCalories} ккал/день</dd></div><div><dt>Цель: ${escapeHtml(goalNames[result.goal] || 'питание')}</dt><dd>${result.recommendedMin}–${result.recommendedMax} ккал/день</dd></div><div><dt>Ориентир на один приём пищи</dt><dd>${result.mealCalories} ккал</dd></div></dl>`;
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
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = 'Входим…';
  try {
    const data = Object.fromEntries(new FormData(event.currentTarget));
    await api('/api/auth/login', { method: 'POST', body: JSON.stringify(data) });
    window.location.assign('/');
  } catch (error) { showMessage(error.message === 'Failed to fetch' ? 'Не удалось связаться с сервером. Убедитесь, что приложение запущено, и попробуйте ещё раз.' : error.message, true); }
  finally { button.disabled = false; button.textContent = originalText; }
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
    document.querySelector('#admin-panel-link')?.remove();
    if (accountPanel && forms) {
      accountPanel.hidden = true;
      forms.hidden = false;
      showMessage('Вы вышли из аккаунта.');
    } else {
      window.location.assign('/');
    }
  } catch (error) { showMessage(error.message, true); }
}

api('/api/user/profile').then(setAccount).catch(() => {});

const grid = document.querySelector('#recipe-grid');
if (grid) {
  const searchInput = document.querySelector('#recipe-search');
  const categorySelect = document.querySelector('#category-filter');
  const filterForm = document.querySelector('#recipe-filters');
  const count = document.querySelector('#catalog-count');
  const pagination = document.querySelector('#recipe-pagination');
  const recipeDialog = document.querySelector('#recipe-dialog');
  const pageSize = 9;
  let recipes = [];
  let currentPage = 1;

  const numberValue = (selector) => {
    const value = document.querySelector(selector).value.trim();
    if (!value) return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  };

  function renderRecipes() {
    const query = searchInput.value.trim().toLocaleLowerCase('ru');
    const category = categorySelect.value;
    const caloriesMin = numberValue('#calories-min');
    const caloriesMax = numberValue('#calories-max');
    const timeMin = numberValue('#time-min');
    const timeMax = numberValue('#time-max');
    const filtered = recipes.filter((recipe) => {
      const name = String(recipe.name || '').toLocaleLowerCase('ru');
      const calories = Number(recipe.calories);
      const time = Number(recipe.cookingTime);
      return name.includes(query)
        && (!category || recipe.category === category)
        && (caloriesMin === null || calories >= caloriesMin)
        && (caloriesMax === null || calories <= caloriesMax)
        && (timeMin === null || time >= timeMin)
        && (timeMax === null || time <= timeMax);
    });
    const pageCount = Math.ceil(filtered.length / pageSize);
    currentPage = Math.min(currentPage, Math.max(pageCount, 1));
    const start = (currentPage - 1) * pageSize;
    const pageRecipes = filtered.slice(start, start + pageSize);
    count.textContent = filtered.length ? `Найдено блюд: ${filtered.length}` : '';
    grid.innerHTML = pageRecipes.length ? pageRecipes.map((recipe) => `<button class="recipe-card" type="button" data-recipe-id="${recipe.id}"><img src="${escapeHtml(recipe.imageUrl)}" alt="${escapeHtml(recipe.name)}" loading="lazy"><span class="recipe-card-body"><span class="recipe-category">${escapeHtml(recipe.category)}</span><strong>${escapeHtml(recipe.name)}</strong><span class="recipe-meta">${recipe.calories} ккал <i>·</i> ${recipe.cookingTime} мин</span><span class="recipe-description">${escapeHtml(recipe.description)}</span><span class="recipe-open">Открыть рецепт ↗</span></span></button>`).join('') : '<p class="catalog-status">Ничего не найдено. Попробуйте изменить запрос или фильтры.</p>';
    pagination.hidden = pageCount <= 1;
    pagination.innerHTML = pageCount > 1 ? Array.from({ length: pageCount }, (_, index) => {
      const page = index + 1;
      return `<button type="button" class="page-button${page === currentPage ? ' active' : ''}" data-page="${page}" aria-label="Страница ${page}"${page === currentPage ? ' aria-current="page"' : ''}>${page}</button>`;
    }).join('') : '';
    pagination.querySelectorAll('[data-page]').forEach((button) => button.addEventListener('click', () => {
      currentPage = Number(button.dataset.page);
      renderRecipes();
      document.querySelector('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    grid.querySelectorAll('[data-recipe-id]').forEach((card) => card.addEventListener('click', () => openRecipe(card.dataset.recipeId)));
  }

  function scaleIngredient(line, people, baseServings) {
    const match = line.match(/^(.+?)\s*[—–-]\s*(\d+(?:[.,]\d+)?|½|¼|¾|⅓|⅔)\s*(.*)$/u);
    if (!match || !baseServings) return line;

    const fractions = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
    const amount = fractions[match[2]] ?? Number(match[2].replace(',', '.'));
    const unit = match[3];
    let scaled = amount * people / baseServings;
    const isCountable = /шт\.?|штук|головк|зубчик|пучок|яиц/u.test(unit.toLocaleLowerCase('ru'));
    scaled = isCountable ? Math.round(scaled * 2) / 2 : Math.round(scaled * 10) / 10;
    const formatted = scaled.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
    return `${match[1]} — ${formatted}${unit ? ` ${unit}` : ''}`;
  }

  function renderIngredients(recipe, people) {
    const ingredientsList = document.querySelector('#recipe-ingredients');
    ingredientsList.innerHTML = recipe.ingredients.split(/\r?\n/)
      .map((line) => `<li>${escapeHtml(scaleIngredient(line, people, Number(recipe.servings)))}</li>`)
      .join('');
  }

  async function openRecipe(id) {
    try {
      const recipe = await api(`/api/recipes/${id}`);
      document.querySelector('#recipe-detail').innerHTML = `<img class="detail-image" src="${escapeHtml(recipe.imageUrl)}" alt="${escapeHtml(recipe.name)}"><div class="detail-content"><span class="recipe-category">${escapeHtml(recipe.category)}</span><h2>${escapeHtml(recipe.name)}</h2><p class="detail-description">${escapeHtml(recipe.description)}</p><div class="detail-stats"><span>◷ ${recipe.cookingTime} минут</span><span>♨ ${recipe.calories} ккал на порцию</span></div><label class="servings-control" for="servings-input">Количество людей<input id="servings-input" type="number" min="1" max="50" step="1" value="${recipe.servings}" inputmode="numeric"><small>Базовый рецепт рассчитан на ${recipe.servings} порций</small></label><h3>Ингредиенты</h3><ul id="recipe-ingredients"></ul><p id="servings-error" class="servings-error" role="status" aria-live="polite"></p><h3>Приготовление</h3><ol>${recipe.steps.split(/\r?\n/).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ol></div>`;
      renderIngredients(recipe, Number(recipe.servings));
      document.querySelector('#servings-input').addEventListener('input', (event) => {
        const input = event.currentTarget;
        const people = Number(input.value);
        const error = document.querySelector('#servings-error');
        if (!Number.isInteger(people) || people < 1 || people > 50) {
          error.textContent = 'Введите целое число от 1 до 50.';
          return;
        }
        error.textContent = '';
        renderIngredients(recipe, people);
      });
      recipeDialog.showModal();
    } catch (error) { grid.innerHTML = `<p class="catalog-status">${escapeHtml(error.message)}</p>`; }
  }

  filterForm.addEventListener('input', () => { currentPage = 1; renderRecipes(); });
  filterForm.addEventListener('change', () => { currentPage = 1; renderRecipes(); });
  filterForm.addEventListener('reset', () => { currentPage = 1; requestAnimationFrame(renderRecipes); });
  recipeDialog.querySelector('.dialog-close').addEventListener('click', () => recipeDialog.close());
  recipeDialog.addEventListener('click', (event) => { if (event.target === recipeDialog) recipeDialog.close(); });
  api('/api/recipes').then((items) => {
    recipes = items;
    [...new Set(items.map((recipe) => recipe.category))].sort((a, b) => a.localeCompare(b, 'ru')).forEach((category) => {
      const option = document.createElement('option'); option.value = category; option.textContent = category; categorySelect.append(option);
    });
    renderRecipes();
    const linkedRecipe = new URLSearchParams(window.location.search).get('recipe');
    if (linkedRecipe && /^\d+$/.test(linkedRecipe)) openRecipe(linkedRecipe);
  }).catch((error) => { grid.innerHTML = `<p class="catalog-status">Не удалось загрузить рецепты: ${escapeHtml(error.message)}</p>`; });
}
