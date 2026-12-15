(() => {
  const meals = [
    { key: 'breakfast', name: 'Завтрак', share: .25 },
    { key: 'lunch', name: 'Обед', share: .35 },
    { key: 'dinner', name: 'Ужин', share: .30 },
    { key: 'snack', name: 'Перекус', share: .10 },
  ];
  const status = document.querySelector('#plan-status');
  const result = document.querySelector('#plan-result');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const kcal = value => `${Math.round(value).toLocaleString('ru-RU')} ккал`;
  const round = value => Math.max(.5, Math.round(value * 2) / 2);
  let recipes = [], currentPlan = null, rotation = 0;

  async function api(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = {'Content-Type':'application/json', ...(options.headers || {})};
    if (!['GET','HEAD'].includes(method)) {
      const csrfResponse = await fetch('/api/auth/csrf', {credentials:'same-origin'});
      if (!csrfResponse.ok) throw Object.assign(new Error('Войдите в личный кабинет, чтобы сохранять и изменять рационы.'), {status:csrfResponse.status});
      const csrf = await csrfResponse.json(); headers[csrf.headerName] = csrf.token;
    }
    const response = await fetch(path, {credentials:'same-origin', ...options, headers});
    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw Object.assign(new Error(payload?.detail || payload?.message || 'Не удалось выполнить запрос.'), {status:response.status});
    return payload;
  }

  function normalize(plan) {
    plan.people = Number(plan.people) || 1;
    plan.days.forEach(day => day.meals.forEach(meal => {
      meal.share = Number(meal.share) || meals.find(item => item.key === meal.key)?.share || .25;
      meal.target = Number(meal.target) || Number(plan.dailyCalories) * meal.share;
      if (!meal.items) meal.items = meal.recipe ? [{recipe:meal.recipe, portions:meal.portions || 1}] : [];
      meal.items = meal.items.filter(item => item.recipe).map(item => ({recipe:item.recipe, portions:round(Number(item.portions) || 1)}));
    }));
    return plan;
  }

  function getIngredients(text) {
    return String(text || '').split(/\r?\n|;/).map(line => {
      const match = line.trim().match(/^(.+?)\s*[—–-]\s*(\d+(?:[.,]\d+)?|½|¼|¾)\s*(.*)$/u);
      if (!match) return line.trim() ? {name:line.trim(), amount:null, unit:''} : null;
      return {name:match[1].trim(), amount:({'½':.5,'¼':.25,'¾':.75}[match[2]] ?? Number(match[2].replace(',','.'))), unit:match[3].trim()};
    }).filter(Boolean);
  }

  function parts(recipe) {
    if (!recipe.ingredientItems?.length) return getIngredients(recipe.ingredients);
    return recipe.ingredientItems.map(line => ({
      name: line.quantity == null && line.note ? line.name + ' — ' + line.note : line.name,
      amount: line.quantity, unit: line.unit || '', cost: line.cost
    }));
  }

  function buildShoppingList(plan) {
    const items = new Map();
    plan.days.forEach(day => day.meals.forEach(meal => meal.items.forEach(item => parts(item.recipe).forEach(part => {
      const raw = part.unit.toLowerCase().replace(/\.$/, '');
      const mass = ['г','гр','кг'].includes(raw);
      const volume = ['мл','л'].includes(raw);
      const unit = mass ? 'кг' : volume ? 'л' : part.unit;
      const divisor = ['г','гр','мл'].includes(raw) ? 1000 : 1;
      const key = JSON.stringify([part.name.toLowerCase(), unit.toLowerCase()]);
      const found = items.get(key) || {key, name:part.name, unit, amount:0, unknown:false, cost:0};
      const ratio = item.portions * plan.people / Math.max(1, Number(item.recipe.servings) || 1);
      if (part.cost == null) found.cost = null;
      else if (found.cost != null) found.cost += part.cost * ratio;
      if (part.amount === null) found.unknown = true;
      else found.amount += part.amount * ratio / divisor;
      items.set(key, found);
    }))));
    return [...items.values()].sort((a,b) => a.name.localeCompare(b.name,'ru'));
  }

  function shoppingText(item) {
    if (item.unknown) return item.name + ' (количество уточните по рецепту)';
    let amount = Number(item.amount.toFixed(9));
    let unit = item.unit;
    if (amount < 1 && (unit === 'кг' || unit === 'л')) {
      amount *= 1000;
      unit = unit === 'кг' ? 'г' : 'мл';
    }
    return `${item.name} — ${amount.toLocaleString('ru-RU', {maximumFractionDigits:3})} ${unit}`.trim();
  }

  function recalculate(plan) {
    plan.days.forEach(day => {
      day.meals.forEach(meal => { meal.calories = meal.items.reduce((sum,item) => sum + Number(item.recipe.calories) * item.portions, 0); });
      day.totalCalories = day.meals.reduce((sum,meal) => sum + meal.calories, 0);
    });
  }

  let profileRange = null;

  function renderStatistics(plan) {
    const target = Number(plan.dailyCalories);
    const total = plan.days.reduce((sum, day) => sum + day.totalCalories, 0);
    const average = Math.round(total / plan.days.length);
    let comparison = '';
    if (profileRange) {
      const {min, max} = profileRange;
      const position = average < min ? 'ниже диапазона' : average > max ? 'выше диапазона' : 'в пределах диапазона';
      comparison = `<p>Среднее за день — ${position} из калькулятора (${min}–${kcal(max)}).</p>`;
    }
    const unique = new Set(plan.days.flatMap(day => day.meals.flatMap(meal =>
      meal.items.map(({recipe}) => String(recipe.id ?? recipe.name)))));
    const scale = Math.max(target, ...plan.days.map(day => day.totalCalories));
    const rows = plan.days.map((day, index) => {
      const delta = Math.round(day.totalCalories) - target;
      const difference = delta === 0 ? 'По цели' : `${delta > 0 ? '+' : '−'}${kcal(Math.abs(delta))}`;
      return `<a class="day-stat" href="#day-${index+1}">
        <span>День ${index+1}</span>
        <span class="stat-track" aria-hidden="true">
          <span style="width:${100 * day.totalCalories / scale}%"></span>
          <i style="left:${100 * target / scale}%"></i>
        </span>
        <strong>${kcal(day.totalCalories)}</strong><span>${difference}</span>
      </a>`;
    });
    document.querySelector('#plan-stats').innerHTML = `
      <dl>
        <div><dt>За весь период</dt><dd>${kcal(total)}</dd></div>
        <div><dt>В среднем за день</dt><dd>${kcal(average)}</dd></div>
        <div><dt>Разных блюд</dt><dd>${unique.size}</dd></div>
      </dl>
      ${comparison}<p>Вертикальная черта — дневная цель ${kcal(target)}. Выберите день, чтобы перейти к меню.</p>
      ${rows.join('')}`;
  }

  const shoppingList = document.querySelector('#shopping-list');
  const shoppingStatus = document.querySelector('#shopping-status');
  const copyButton = document.querySelector('#copy-shopping-list');
  const resetButton = document.querySelector('#reset-shopping');

  function updateShoppingCount() {
    const total = shoppingList.querySelectorAll('input[type=checkbox]').length;
    const bought = shoppingList.querySelectorAll('input:checked').length;
    document.querySelector('#shopping-count').textContent =
      `Человек в плане — ${currentPlan.people}. Куплено ${bought} из ${total}.`;
    copyButton.disabled = total === bought;
    resetButton.disabled = bought === 0;
    shoppingStatus.textContent = total && total === bought ? 'Все продукты куплены.' : '';
  }

  const limit = document.querySelector('#budget-limit');
  const planBudget = document.querySelector('#plan-budget');
  const prices = new Map();
  let products = [];
  const money = value => value.toLocaleString('ru-RU', {maximumFractionDigits:2}) + ' сом';

  function updateBudget() {
    let sum = 0;
    let count = 0;
    let invalid = !limit.validity.valid;
    products.forEach(product => {
      if (!prices.has(product.key)) {
        if (product.cost != null) {
          sum += product.cost;
          count++;
        }
        return;
      }
      const price = prices.get(product.key);
      if (price === null) invalid = true;
      if (price == null) return;
      count++;
      sum += price * (product.unknown ? 1 : product.amount);
    });
    const total = Math.round((sum + Number.EPSILON) * 100) / 100;
    document.querySelector('#budget-total').textContent = count ? money(total) : '—';
    document.querySelector('#budget-person').textContent = count ? money(total / currentPlan.people) : '—';
    const status = document.querySelector('#budget-status');
    let message = `Указано цен — ${count} из ${products.length}.`;
    const balance = limit.valueAsNumber - total;
    const exceeded = count > 0 && balance < 0;
    const summary = document.querySelector('#plan-cost');
    summary.textContent = count ? `На всех за весь период ≈ ${money(total)} · ${money(total / currentPlan.people)} на человека` : 'Стоимость не рассчитана';
    if (count < products.length) summary.textContent += ' · учтены не все цены';
    if (exceeded) summary.textContent += ' · сверх бюджета ' + money(-balance);
    summary.classList.toggle('over-budget', exceeded);
    if (invalid) message += ' Введите сумму от 0 с точностью до тыйынов.';
    else if (exceeded) message += ' Превышение на ' + money(-balance) + '.';
    else if (count < products.length) message += ' Итог учитывает только заполненные цены.';
    else if (count && limit.value) message += ' Остаток — ' + money(balance) + '.';
    status.textContent = message;
    status.classList.toggle('over-budget', invalid || exceeded);
  }

  limit.addEventListener('input', () => {
    currentPlan.budget = limit.value === '' ? null : limit.valueAsNumber;
    planBudget.value = limit.value;
    updateBudget();
  });
  shoppingList.addEventListener('input', event => {
    const input = event.target;
    if (!input.matches('.product-price')) return;
    const product = products[input.dataset.index];
    if (!input.validity.valid) prices.set(product.key, null);
    else if (input.value === '') prices.set(product.key, undefined);
    else prices.set(product.key, input.valueAsNumber);
    updateBudget();
  });

  function renderShopping(plan, switching) {
    const checked = new Set();
    if (!switching) {
      shoppingList.querySelectorAll('input:checked').forEach(input => checked.add(input.value));
    }
    if (switching) {
      prices.clear();
      limit.value = plan.budget ?? '';
      planBudget.value = limit.value;
    }
    products = buildShoppingList(plan);
    shoppingList.innerHTML = products.map((product, index) => {
      const item = shoppingText(product);
      const catalogPrice = product.cost == null ? '' : Number((product.cost / (product.amount || 1)).toFixed(2));
      const price = prices.has(product.key) ? prices.get(product.key) : catalogPrice;
      const label = product.unknown ? 'сом за всё' : 'сом / ' + (product.unit || 'ед.');
      return `<li>
        <label><input type="checkbox" value="${esc(item)}" ${checked.has(item) ? 'checked' : ''}><span>${esc(item)}</span></label>
        <label class="price-label"><input class="product-price" type="number" min="0" step="0.01"
          inputmode="decimal" data-index="${index}" placeholder="Цена" value="${price ?? ''}"
          aria-label="${esc(product.name)}, ${esc(label)}">${esc(label)}</label>
      </li>`;
    }).join('') || '<li>В рецептах не указаны ингредиенты.</li>';
    updateBudget();
    updateShoppingCount();
  }

  shoppingList.addEventListener('change', updateShoppingCount);
  resetButton.addEventListener('click', () => {
    shoppingList.querySelectorAll('input:checked').forEach(input => input.checked = false);
    updateShoppingCount();
  });
  copyButton.addEventListener('click', async () => {
    const remaining = [...shoppingList.querySelectorAll('input[type=checkbox]:not(:checked)')];
    try {
      await navigator.clipboard.writeText(remaining.map(input => `• ${input.value}`).join('\n'));
      shoppingStatus.textContent = 'Оставшиеся продукты скопированы.';
    } catch {
      shoppingStatus.textContent = 'Выделите нужные продукты и скопируйте их вручную.';
    }
  });

  async function renderSavedPlans() {
    const section = document.querySelector('#saved-plans-section');
    const note = document.querySelector('#saved-plans-note');
    const list = document.querySelector('#saved-plans-list');
    section.hidden = false;
    try {
      const plans = await api('/api/user/meal-plans');
      note.textContent = plans.length ? 'Рационы привязаны к вашему аккаунту.' : 'Сохранённых рационов пока нет.';
      list.innerHTML = plans.map(plan => `<article class="saved-plan-row"><button type="button" class="saved-plan-open" data-open="${plan.id}"><strong>${esc(plan.title)}</strong><span>${plan.daysCount} дн. · ${kcal(plan.dailyCalories)} в день</span></button><div class="plan-actions"><button type="button" class="button button-light" data-duplicate="${plan.id}">Дублировать</button><button type="button" class="saved-plan-delete" data-delete="${plan.id}" aria-label="Удалить рацион">×</button></div></article>`).join('');
      list.querySelectorAll('[data-open]').forEach(button => button.onclick = () => { const saved = plans.find(item => String(item.id) === button.dataset.open); renderPlan({...structuredClone(saved.plan), id:saved.id, title:saved.title}); });
      list.querySelectorAll('[data-duplicate]').forEach(button => button.onclick = async () => {
        try { await api(`/api/user/meal-plans/${button.dataset.duplicate}/duplicate`, {method:'POST'}); await renderSavedPlans(); status.textContent = 'Рацион дублирован.'; }
        catch (error) { status.textContent = error.message; }
      });
      list.querySelectorAll('[data-delete]').forEach(button => button.onclick = async () => {
        try { await api(`/api/user/meal-plans/${button.dataset.delete}`, {method:'DELETE'}); if (String(currentPlan?.id) === button.dataset.delete) { currentPlan.id = null; document.querySelector('#save-plan').textContent = 'Сохранить рацион'; } await renderSavedPlans(); status.textContent = 'Рацион удалён.'; }
        catch (error) { status.textContent = error.message; }
      });
    } catch (error) {
      list.innerHTML = '';
      note.innerHTML = error.status === 401 ? 'Чтобы сохранять и открывать рационы, <a href="/account.html">войдите в личный кабинет</a>.' : esc(error.message);
    }
  }

  function refreshCatalog(plan) {
    const catalog = new Map(recipes.map(recipe => [String(recipe.id), recipe]));
    for (const day of plan.days) {
      for (const meal of day.meals) {
        for (const item of meal.items) item.recipe = catalog.get(String(item.recipe.id)) || item.recipe;
      }
    }
  }

  function renderPlan(plan) {
    const switching = currentPlan !== plan;
    currentPlan = normalize(plan);
    if (switching && plan.id && recipes.length) refreshCatalog(plan);
    recalculate(currentPlan);
    result.hidden = false;
    if (switching) {
      document.querySelector('#plan-days').value = plan.days.length;
      document.querySelector('#daily-calories').value = plan.dailyCalories;
      document.querySelector('#plan-people').value = plan.people;
      document.querySelector('#plan-title').value = plan.title || 'Мой рацион';
    }
    renderStatistics(plan);
    document.querySelector('#save-plan').textContent = currentPlan.id ? 'Обновить рацион' : 'Сохранить рацион';
    document.querySelector('#result-title').textContent = `Рацион на ${currentPlan.days.length} ${currentPlan.days.length === 1 ? 'день' : currentPlan.days.length < 5 ? 'дня' : 'дней'}`;
    document.querySelector('#daily-plan-list').innerHTML = currentPlan.days.map((day,dayIndex) => `<article class="plan-day" id="day-${dayIndex+1}"><header class="plan-day-heading"><div><span class="step-label">ДЕНЬ ${dayIndex+1}</span><h3>День ${dayIndex+1}</h3></div><strong>${kcal(day.totalCalories)} <small>/ цель ${kcal(currentPlan.dailyCalories)}</small></strong></header><div class="meal-grid">${day.meals.map((meal,mealIndex) => `<article class="meal-card"><div class="meal-card-top"><div><span class="meal-name">${esc(meal.name || meals[mealIndex].name)}</span><span class="meal-target">${Math.round(meal.share*100)}% · ${kcal(meal.calories)}</span></div></div><div class="meal-items">${meal.items.map((item,itemIndex) => `<div class="meal-item"><span class="print-dish">${esc(item.recipe.name)} · порций на человека — ${item.portions.toLocaleString("ru-RU")}</span><select data-recipe="${dayIndex},${mealIndex},${itemIndex}" aria-label="Выбрать блюдо">${recipes.map(recipe => `<option value="${recipe.id}" ${String(recipe.id)===String(item.recipe.id)?'selected':''}>${esc(recipe.name)} · ${kcal(recipe.calories)}${recipe.costPerServing == null ? '' : ' · ' + money(recipe.costPerServing) + '/порция'}</option>`).join('')}</select><label>Порций<input data-portions="${dayIndex},${mealIndex},${itemIndex}" type="number" min="0.5" max="50" step="0.5" value="${item.portions}"></label><select data-move="${dayIndex},${mealIndex},${itemIndex}" aria-label="Перенести блюдо">${currentPlan.days.flatMap((_,d) => meals.map((m,mi) => ({d,mi,label:`День ${d+1} · ${m.name}`}))).map(dest => `<option value="${dest.d},${dest.mi}" ${dest.d===dayIndex&&dest.mi===mealIndex?'selected':''}>${dest.label}</option>`).join('')}</select><button type="button" class="saved-plan-delete" data-remove="${dayIndex},${mealIndex},${itemIndex}" aria-label="Удалить блюдо">×</button></div>`).join('')}<button type="button" class="button button-light add-meal" data-add="${dayIndex},${mealIndex}">+ Добавить блюдо</button></div></article>`).join('')}</div></article>`).join('');
    document.querySelectorAll('[data-recipe]').forEach(select => select.onchange = () => { const [d,m,i] = select.dataset.recipe.split(',').map(Number); currentPlan.days[d].meals[m].items[i].recipe = recipes.find(recipe => String(recipe.id) === select.value); renderPlan(currentPlan); });
    document.querySelectorAll('[data-portions]').forEach(input => input.onchange = () => { const [d,m,i] = input.dataset.portions.split(',').map(Number), value = Number(input.value); if (value < .5 || value > 50) { input.value = currentPlan.days[d].meals[m].items[i].portions; return; } currentPlan.days[d].meals[m].items[i].portions = round(value); renderPlan(currentPlan); });
    document.querySelectorAll('[data-remove]').forEach(button => button.onclick = () => { const [d,m,i] = button.dataset.remove.split(',').map(Number); currentPlan.days[d].meals[m].items.splice(i,1); renderPlan(currentPlan); });
    document.querySelectorAll('[data-move]').forEach(select => select.onchange = () => { const [d,m,i] = select.dataset.move.split(',').map(Number), [toDay,toMeal] = select.value.split(',').map(Number); if (d === toDay && m === toMeal) return; const [item] = currentPlan.days[d].meals[m].items.splice(i,1); currentPlan.days[toDay].meals[toMeal].items.push(item); renderPlan(currentPlan); });
    document.querySelectorAll('[data-add]').forEach(button => button.onclick = () => { const [d,m] = button.dataset.add.split(',').map(Number); if (recipes.length) currentPlan.days[d].meals[m].items.push({recipe:recipes[0], portions:1}); renderPlan(currentPlan); });
    renderShopping(plan, switching);
  }

  function fitBudget(plan) {
    const priced = recipes.filter(recipe => recipe.totalCost != null && recipe.servings > 0);
    if (!priced.length) return 'Нет блюд с рассчитанной стоимостью.';
    const slots = plan.days.flatMap(day => day.meals.map(meal => {
      const main = ['Первые блюда','Вторые блюда','Мясные блюда','Мучные блюда'];
      const categories = {
        breakfast: ['Завтраки','Каши','Выпечка'],
        lunch: main, dinner: main,
        snack: ['Напитки','Закуски','Десерты','Выпечка']
      };
      const matching = priced.filter(recipe => categories[meal.key].includes(recipe.category));
      const options = (matching.length ? matching : priced).map(recipe => {
        const portions = round(meal.target / recipe.calories);
        const cost = recipe.totalCost * portions * plan.people / recipe.servings;
        const error = Math.abs(recipe.calories * portions - meal.target);
        return {recipe, portions, cost, error};
      });
      const closest = Math.min(...options.map(option => option.error));
      const suitable = options.filter(option => option.error <= Math.max(closest, meal.target * 0.15));
      const minimum = Math.min(...suitable.map(option => option.cost));
      return {meal, suitable, minimum};
    }));
    let reserve = slots.reduce((sum, slot) => sum + slot.minimum, 0);
    if (Math.round(reserve * 100) > Math.round(plan.budget * 100)) {
      return `С этим лимитом подобрать рацион не удалось. Для выбранной калорийности нужно примерно ${money(reserve)} на всех. Увеличьте бюджет или сократите период.`;
    }
    let remaining = plan.budget;
    const used = new Map();
    slots.forEach(({meal, suitable, minimum}, index) => {
      reserve -= minimum;
      const allowance = minimum + Math.max(0, remaining - reserve - minimum) / (slots.length - index);
      const score = option => option.error / meal.target + (used.get(option.recipe.id) || 0) * 0.07;
      const choices = suitable.filter(option => option.cost <= allowance + 1e-8);
      choices.sort((a,b) => score(a) - score(b) || a.cost - b.cost);
      const {recipe, portions, cost} = choices[0];
      meal.items = [{recipe, portions}];
      used.set(recipe.id, (used.get(recipe.id) || 0) + 1);
      remaining -= cost;
    });
    return null;
  }

  function compose(daysCount,dailyCalories,people) {
    const days = Array.from({length:daysCount},(_,dayIndex) => ({index:dayIndex+1,meals:meals.map((meal,mealIndex) => {
      const target = dailyCalories * meal.share;
      const choices = recipes.filter(recipe => Number(recipe.calories)>0).map(recipe => ({recipe,portions:round(target/Number(recipe.calories))})).sort((a,b) => Math.abs(a.recipe.calories*a.portions-target)-Math.abs(b.recipe.calories*b.portions-target));
      const choice = choices[(dayIndex+mealIndex+rotation)%Math.max(1,Math.min(4,choices.length))];
      return {...meal,target,items:choice?[choice]:[]};
    })}));
    return {id:null,title:'Мой рацион',dailyCalories,people,days};
  }

  document.querySelector('#plan-form').addEventListener('submit',event => {
    event.preventDefault();
    const days = Number(document.querySelector('#plan-days').value), calories = Number(document.querySelector('#daily-calories').value), people = Number(document.querySelector('#plan-people').value);
    if (!recipes.length) { status.textContent = 'В каталоге пока нет блюд для составления плана.'; return; }
    if (!Number.isInteger(days)||days<1||days>7||calories<800||calories>6000||people<1||people>50) { status.textContent = 'Проверьте число дней, калории и количество людей.'; return; }
    rotation++;
    const plan = compose(days, calories, people);
    if (planBudget.value !== '') {
      plan.budget = planBudget.valueAsNumber;
      const error = fitBudget(plan);
      if (error) {
        status.textContent = error;
        return;
      }
    }
    renderPlan(plan);
    status.textContent = 'Рацион готов. Меняйте блюда, порции и состав приёмов пищи.';
  });

  document.querySelector('#save-plan').addEventListener('click', async () => {
    if (!currentPlan) return;
    const button = document.querySelector('#save-plan'), title = document.querySelector('#plan-title').value.trim();
    if (!title) { status.textContent = 'Укажите название рациона.'; return; }
    const isUpdate = Boolean(currentPlan.id), path = isUpdate ? `/api/user/meal-plans/${currentPlan.id}` : '/api/user/meal-plans';
    currentPlan.title = title; button.disabled = true;
    try {
      const saved = await api(path,{method:isUpdate?'PUT':'POST',body:JSON.stringify({title,dailyCalories:currentPlan.dailyCalories,daysCount:currentPlan.days.length,plan:currentPlan})});
      currentPlan.id = saved.id; currentPlan.title = saved.title; button.textContent = 'Обновить рацион'; await renderSavedPlans(); status.textContent = 'Рацион сохранён в базе данных.';
    } catch (error) { status.textContent = error.status === 401 ? 'Войдите в личный кабинет, чтобы сохранять рационы.' : error.message; }
    finally { button.disabled = false; }
  });
  document.querySelector('#print-plan').addEventListener('click',() => window.print());

  renderSavedPlans();
  const goalInput = document.querySelector('#daily-calories');
  const queryGoal = Number(new URLSearchParams(location.search).get('calories'));
  let goalChosen = queryGoal >= 800 && queryGoal <= 6000;
  if (goalChosen) goalInput.value = Math.round(queryGoal);
  goalInput.addEventListener('input', () => { goalChosen = true; });

  api('/api/user/profile').then(profile => {
    const calc = profile?.lastCalculation;
    if (!calc) return;
    const min = Number(calc.recommendedMin), max = Number(calc.recommendedMax);
    if (min > 0 && max >= min && Number.isFinite(max)) profileRange = {min, max};
    const target = profileRange ? (min + max) / 2 : Number(calc.dailyCalories);
    if (currentPlan) renderStatistics(currentPlan);
    else if (!goalChosen && target >= 800 && target <= 6000) goalInput.value = Math.round(target);
  }).catch(() => {}); // Для гостя профиль недоступен.

  api('/api/recipes').then(data => {
    recipes = data.filter(recipe => recipe && Number(recipe.calories) > 0);
    status.textContent = recipes.length ? `Доступно блюд для меню: ${recipes.length}.` : 'В каталоге пока нет блюд для составления плана.';
    if (currentPlan) {
      refreshCatalog(currentPlan);
      renderPlan(currentPlan);
    }
  }).catch(() => { status.textContent = 'Не удалось загрузить каталог блюд.'; });
})();
