(() => {
  const meals = [
    { key: 'breakfast', name: 'Завтрак', share: .25 },
    { key: 'lunch', name: 'Обед', share: .35 },
    { key: 'dinner', name: 'Ужин', share: .30 },
    { key: 'snack', name: 'Перекус', share: .10 },
  ];
  const status = document.querySelector('#plan-status');
  const planForm = document.querySelector('#plan-form');
  const planResult = document.querySelector('#plan-result');
  let recipes = [];
  let currentPlan = null;
  let rotation = 0;
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const kcal = (value) => `${Math.round(value).toLocaleString('ru-RU')} ккал`;
  function roundPortions(value) { return Math.max(.5, Math.round(value * 2) / 2); }
  function formatPortions(value) {
    const whole = Math.floor(value);
    const half = value % 1 >= .5;
    if (!whole && half) return '½ порции';
    const lastTwo = whole % 100;
    const last = whole % 10;
    const unit = lastTwo >= 11 && lastTwo <= 14 ? 'порций' : last === 1 ? 'порция' : last >= 2 && last <= 4 ? 'порции' : 'порций';
    return `${whole}${half ? '½' : ''} ${unit}`;
  }
  async function planApi(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (!['GET', 'HEAD'].includes(method)) {
      const csrfResponse = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
      if (!csrfResponse.ok) throw Object.assign(new Error('Войдите в аккаунт, чтобы сохранять и управлять рационами.'), { status: csrfResponse.status });
      const csrf = await csrfResponse.json();
      headers[csrf.headerName] = csrf.token;
    }
    const response = await fetch(path, { credentials: 'same-origin', ...options, headers });
    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw Object.assign(new Error(payload?.detail || payload?.message || 'Не удалось выполнить запрос.'), { status: response.status });
    return payload;
  }

  function getIngredients(text) {
    return String(text || '').split(/\r?\n|;/).map(line => {
      const match = line.trim().match(/^(.+?)\s*[—–-]\s*(\d+(?:[.,]\d+)?|½|¼|¾)\s*(.*)$/u);
      if (!match) return line.trim() ? { name: line.trim(), amount: null, unit: '' } : null;
      const amount = ({'½': .5, '¼': .25, '¾': .75})[match[2]] ?? Number(match[2].replace(',', '.'));
      return { name: match[1].trim(), amount, unit: match[3].trim() };
    }).filter(Boolean);
  }
  function formatAmount(value) { return Number(value.toFixed(value < 10 ? 2 : 1)).toLocaleString('ru-RU'); }
  function buildShoppingList(plan) {
    const items = new Map();
    plan.days.forEach(day => day.meals.forEach(meal => getIngredients(meal.recipe.ingredients).forEach(item => {
      const key = `${item.name.toLocaleLowerCase('ru')}|${item.unit.toLocaleLowerCase('ru')}`;
      const found = items.get(key) || { name: item.name, unit: item.unit, amount: 0, unknown: false };
      if (item.amount === null) found.unknown = true; else found.amount += item.amount * meal.portions / Math.max(1, Number(meal.recipe.servings) || 1);
      items.set(key, found);
    })));
    return [...items.values()].sort((a,b) => a.name.localeCompare(b.name,'ru')).map(item => `${item.name}${item.amount ? ` — ${formatAmount(item.amount)}${item.unit ? ` ${item.unit}` : ''}` : ''}${item.unknown ? ' (количество уточните по рецепту)' : ''}`);
  }
  async function renderSavedPlans() {
    const section = document.querySelector('#saved-plans-section');
    const note = document.querySelector('#saved-plans-note');
    const list = document.querySelector('#saved-plans-list');
    section.hidden = false;
    try {
      const plans = await planApi('/api/user/meal-plans');
      note.textContent = plans.length ? 'Рационы привязаны к вашему аккаунту.' : 'Сохранённых рационов пока нет.';
      list.innerHTML = plans.map(plan => `<article class="saved-plan-row"><button type="button" class="saved-plan-open" data-open-plan="${esc(plan.id)}"><strong>${esc(plan.title)}</strong><span>${esc(plan.daysCount)} дн. · ${kcal(plan.dailyCalories)} в день · ${new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(new Date(plan.updatedAt))}</span></button><button type="button" class="saved-plan-copy" data-copy-plan="${esc(plan.id)}" aria-label="Создать копию рациона">Копия</button><button type="button" class="saved-plan-delete" data-delete-plan="${esc(plan.id)}" aria-label="Удалить рацион">×</button></article>`).join('');
      list.querySelectorAll('[data-open-plan]').forEach(button => button.addEventListener('click', async () => {
        try { const saved = await planApi(`/api/user/meal-plans/${button.dataset.openPlan}`); const plan = {...saved.plan, id:saved.id, title:saved.title, dailyCalories:saved.dailyCalories}; renderPlan(plan); document.querySelector('#plan-title').value = plan.title; status.textContent = 'Рацион загружен из базы данных.'; }
        catch (error) { status.textContent = error.message; }
      }));
      list.querySelectorAll('[data-copy-plan]').forEach(button => button.addEventListener('click', async () => {
        try { await planApi(`/api/user/meal-plans/${button.dataset.copyPlan}/duplicate`, {method:'POST'}); await renderSavedPlans(); status.textContent = 'Копия рациона создана.'; }
        catch (error) { status.textContent = error.message; }
      }));
      list.querySelectorAll('[data-delete-plan]').forEach(button => button.addEventListener('click', async () => {
        try { await planApi(`/api/user/meal-plans/${button.dataset.deletePlan}`, {method:'DELETE'}); if (String(currentPlan?.id) === button.dataset.deletePlan) currentPlan.id = null; await renderSavedPlans(); status.textContent = 'Рацион удалён.'; }
        catch (error) { status.textContent = error.message; }
      }));
    } catch (error) {
      list.innerHTML = '';
      note.innerHTML = error.status === 401 ? 'Чтобы сохранять и открывать рационы, <a href="/account.html">войдите в личный кабинет</a>.' : esc(error.message);
    }
  }
  function renderPlan(plan) {
    const isSamePlan = currentPlan === plan;
    plan.days.forEach(day => {
      day.meals.forEach(meal => {
        meal.portions = roundPortions(meal.target / Number(meal.recipe.calories));
        meal.actualCalories = Number(meal.recipe.calories) * meal.portions;
      });
      day.totalCalories = day.meals.reduce((sum, meal) => sum + meal.actualCalories, 0);
    });
    currentPlan = plan;
    planResult.hidden = false;
    if (!isSamePlan) document.querySelector('#plan-title').value = plan.title || 'Мой рацион';
    document.querySelector('#save-plan').textContent = plan.id ? 'Обновить рацион' : 'Сохранить рацион';
    document.querySelector('#result-title').textContent = `Рацион на ${plan.days.length} ${plan.days.length === 1 ? 'день' : plan.days.length < 5 ? 'дня' : 'дней'}`;
    document.querySelector('#daily-plan-list').innerHTML = plan.days.map(day => `<article class="plan-day"><header class="plan-day-heading"><div><span class="step-label">ДЕНЬ ${day.index}</span><h3>День ${day.index}</h3></div><strong>${kcal(day.totalCalories)} <small>/ цель ${kcal(plan.dailyCalories)}</small></strong></header><div class="meal-grid">${day.meals.map(meal => `<article class="meal-card"><div class="meal-card-top"><div><span class="meal-name">${meal.name}</span><span class="meal-target">Ориентир ${kcal(meal.target)} · ${Math.round(meal.share * 100)}%</span></div><span class="meal-icon ${meal.key}" aria-hidden="true">${{breakfast:'☀',lunch:'◉',dinner:'☾',snack:'✳'}[meal.key]}</span></div><label class="sr-only" for="meal-${day.index}-${meal.key}">Блюдо: ${meal.name}, день ${day.index}</label><select id="meal-${day.index}-${meal.key}" data-day="${day.index - 1}" data-meal="${meal.key}">${recipes.map(recipe => `<option value="${recipe.id}" ${String(recipe.id) === String(meal.recipe.id) ? 'selected' : ''}>${esc(recipe.name)} · ${kcal(recipe.calories)}</option>`).join('')}</select><p class="meal-scaled">${formatPortions(meal.portions)} · ${kcal(meal.actualCalories)}</p><a class="meal-recipe-link" href="/?recipe=${encodeURIComponent(meal.recipe.id)}#catalog">Открыть рецепт ↗</a></article>`).join('')}</div></article>`).join('');
    document.querySelectorAll('#daily-plan-list select').forEach(select => select.addEventListener('change', () => {
      const day = currentPlan.days[Number(select.dataset.day)];
      const meal = day.meals.find(item => item.key === select.dataset.meal);
      const recipe = recipes.find(item => String(item.id) === select.value);
      if (!meal || !recipe || !Number(recipe.calories)) return;
      meal.recipe = recipe; meal.portions = roundPortions(meal.target / Number(recipe.calories)); meal.actualCalories = Number(recipe.calories) * meal.portions;
      day.totalCalories = day.meals.reduce((sum, item) => sum + item.actualCalories, 0);
      renderPlan(currentPlan);
    }));
    document.querySelector('#shopping-list').innerHTML = buildShoppingList(plan).map(item => `<li>${esc(item)}</li>`).join('') || '<li>В рецептах не указаны ингредиенты.</li>';
  }
  function compose(daysCount, dailyCalories) {
    const days = Array.from({length: daysCount}, (_, dayIndex) => {
      const chosen = meals.map((meal, mealIndex) => {
        const target = dailyCalories * meal.share;
        const choices = recipes.filter(recipe => Number(recipe.calories) > 0).map(recipe => {
          const portions = roundPortions(target / Number(recipe.calories));
          return { recipe, portions, actualCalories: Number(recipe.calories) * portions };
        }).sort((a,b) => Math.abs(a.actualCalories-target)-Math.abs(b.actualCalories-target));
        const close = choices.slice(0, Math.min(4, choices.length));
        const choice = close[(dayIndex + mealIndex + rotation) % close.length];
        return { ...meal, target, recipe: choice.recipe, portions: choice.portions, actualCalories: choice.actualCalories };
      });
      return { index: dayIndex + 1, meals: chosen, totalCalories: chosen.reduce((sum,item) => sum + item.actualCalories, 0) };
    });
    return { id: null, title: `Рацион · ${daysCount} ${daysCount === 1 ? 'день' : daysCount < 5 ? 'дня' : 'дней'}`, dailyCalories, days, savedAt: null };
  }
  planForm.addEventListener('submit', event => {
    event.preventDefault();
    const days = Number(document.querySelector('#plan-days').value);
    const calories = Number(document.querySelector('#daily-calories').value);
    if (!recipes.length) { status.textContent = 'В каталоге пока нет блюд для составления плана.'; return; }
    if (!Number.isInteger(days) || days < 1 || days > 7 || !Number.isFinite(calories) || calories < 800 || calories > 6000) { status.textContent = 'Укажите от 1 до 7 дней и от 800 до 6000 ккал в день.'; return; }
    rotation++; renderPlan(compose(days, calories)); status.textContent = 'Меню готово. Можно заменить любое блюдо в списке.';
  });
  document.querySelector('#save-plan').addEventListener('click', async () => {
    if (!currentPlan) return;
    const button = document.querySelector('#save-plan');
    const title = document.querySelector('#plan-title').value.trim();
    if (!title) { status.textContent = 'Укажите название рациона.'; return; }
    const isUpdate = Boolean(currentPlan.id);
    const url = isUpdate ? `/api/user/meal-plans/${currentPlan.id}` : '/api/user/meal-plans';
    const body = {title, dailyCalories:currentPlan.dailyCalories, daysCount:currentPlan.days.length, plan:currentPlan};
    button.disabled = true;
    try {
      const saved = await planApi(url, {method:isUpdate ? 'PUT' : 'POST', body:JSON.stringify(body)});
      currentPlan.id = saved.id; currentPlan.title = saved.title;
      button.textContent = 'Обновить рацион';
      await renderSavedPlans();
      status.textContent = 'Рацион сохранён в базе данных.';
    } catch (error) { status.textContent = error.status === 401 ? 'Войдите в личный кабинет, чтобы сохранять рационы.' : error.message; }
    finally { button.disabled = false; }
  });
  document.querySelector('#copy-shopping-list').addEventListener('click', async () => {
    const text = buildShoppingList(currentPlan).map(item => `• ${item}`).join('\n');
    try { await navigator.clipboard.writeText(text); document.querySelector('#shopping-status').textContent = 'Список скопирован.'; }
    catch { document.querySelector('#shopping-status').textContent = 'Не удалось скопировать. Выделите список и скопируйте его вручную.'; }
  });
  renderSavedPlans();
  fetch('/api/user/profile', {credentials:'same-origin'}).then(response => response.ok ? response.json() : null).then(profile => {
    const result = profile?.lastCalculation;
    if (!result) return;
    const min = Number(result.recommendedMin);
    const max = Number(result.recommendedMax);
    const daily = Number(result.dailyCalories);
    const target = min > 0 && max >= min ? (min + max) / 2 : daily;
    if (target >= 800 && target <= 6000) document.querySelector('#daily-calories').value = Math.round(target);
  }).catch(() => {});
  fetch('/api/recipes', {credentials:'same-origin'}).then(response => { if (!response.ok) throw new Error('Не удалось загрузить каталог блюд.'); return response.json(); }).then(data => {
    recipes = data.filter(recipe => recipe && Number(recipe.calories) > 0);
    status.textContent = recipes.length ? `Доступно блюд для меню: ${recipes.length}. Нормы калорий для приёмов пищи рассчитаны от вашей дневной цели.` : 'В каталоге пока нет блюд для составления плана.';
    if (recipes.length) { const goal = new URLSearchParams(location.search).get('calories'); const parsed = Number(goal); if (parsed >= 800 && parsed <= 6000) document.querySelector('#daily-calories').value = Math.round(parsed); }
  }).catch(error => { status.textContent = error.message; });
})();
