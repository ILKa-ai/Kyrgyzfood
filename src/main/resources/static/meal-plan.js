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

  function buildShoppingList(plan) {
    const items = new Map();
    plan.days.forEach(day => day.meals.forEach(meal => meal.items.forEach(item => getIngredients(item.recipe.ingredients).forEach(part => {
      const key = `${part.name.toLocaleLowerCase('ru')}|${part.unit.toLocaleLowerCase('ru')}`;
      const found = items.get(key) || {name:part.name, unit:part.unit, amount:0, unknown:false};
      if (part.amount === null) found.unknown = true;
      else found.amount += part.amount * item.portions * plan.people / Math.max(1, Number(item.recipe.servings) || 1);
      items.set(key, found);
    }))));
    return [...items.values()].sort((a,b) => a.name.localeCompare(b.name,'ru')).map(item => `${item.name}${item.amount ? ` — ${Number(item.amount.toFixed(item.amount < 10 ? 2 : 1)).toLocaleString('ru-RU')}${item.unit ? ` ${item.unit}` : ''}` : ''}${item.unknown ? ' (количество уточните по рецепту)' : ''}`);
  }

  function recalculate(plan) {
    plan.days.forEach(day => {
      day.meals.forEach(meal => { meal.calories = meal.items.reduce((sum,item) => sum + Number(item.recipe.calories) * item.portions, 0); });
      day.totalCalories = day.meals.reduce((sum,meal) => sum + meal.calories, 0);
    });
  }

  async function renderSavedPlans() {
    const section = document.querySelector('#saved-plans-section');
    const note = document.querySelector('#saved-plans-note');
    const list = document.querySelector('#saved-plans-list');
    section.hidden = false;
    try {
      const plans = await api('/api/user/meal-plans');
      note.textContent = plans.length ? 'Рационы привязаны к вашему аккаунту.' : 'Сохранённых рационов пока нет.';
      list.innerHTML = plans.map(plan => `<article class="saved-plan-row"><button type="button" class="saved-plan-open" data-open="${plan.id}"><strong>${esc(plan.title)}</strong><span>${plan.daysCount} дн. · ${kcal(plan.dailyCalories)} в день</span></button><div class="plan-actions"><button type="button" class="button button-light" data-duplicate="${plan.id}">Дублировать</button><button type="button" class="saved-plan-delete" data-delete="${plan.id}" aria-label="Удалить рацион">×</button></div></article>`).join('');
      list.querySelectorAll('[data-open]').forEach(button => button.onclick = () => { const saved = plans.find(item => String(item.id) === button.dataset.open); renderPlan({...saved.plan, id:saved.id, title:saved.title}); });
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

  function renderPlan(plan) {
    currentPlan = normalize(plan); recalculate(currentPlan); result.hidden = false;
    document.querySelector('#plan-title').value = currentPlan.title || 'Мой рацион';
    document.querySelector('#save-plan').textContent = currentPlan.id ? 'Обновить рацион' : 'Сохранить рацион';
    document.querySelector('#result-title').textContent = `Рацион на ${currentPlan.days.length} ${currentPlan.days.length === 1 ? 'день' : currentPlan.days.length < 5 ? 'дня' : 'дней'}`;
    document.querySelector('#daily-plan-list').innerHTML = currentPlan.days.map((day,dayIndex) => `<article class="plan-day"><header class="plan-day-heading"><div><span class="step-label">ДЕНЬ ${dayIndex+1}</span><h3>День ${dayIndex+1}</h3></div><strong>${kcal(day.totalCalories)} <small>/ цель ${kcal(currentPlan.dailyCalories)}</small></strong></header><div class="meal-grid">${day.meals.map((meal,mealIndex) => `<article class="meal-card"><div class="meal-card-top"><div><span class="meal-name">${esc(meal.name || meals[mealIndex].name)}</span><span class="meal-target">${Math.round(meal.share*100)}% · ${kcal(meal.calories)}</span></div></div><div class="meal-items">${meal.items.map((item,itemIndex) => `<div class="meal-item"><select data-recipe="${dayIndex},${mealIndex},${itemIndex}" aria-label="Выбрать блюдо">${recipes.map(recipe => `<option value="${recipe.id}" ${String(recipe.id)===String(item.recipe.id)?'selected':''}>${esc(recipe.name)} · ${kcal(recipe.calories)}</option>`).join('')}</select><label>Порций<input data-portions="${dayIndex},${mealIndex},${itemIndex}" type="number" min="0.5" max="50" step="0.5" value="${item.portions}"></label><select data-move="${dayIndex},${mealIndex},${itemIndex}" aria-label="Перенести блюдо">${currentPlan.days.flatMap((_,d) => meals.map((m,mi) => ({d,mi,label:`День ${d+1} · ${m.name}`}))).map(dest => `<option value="${dest.d},${dest.mi}" ${dest.d===dayIndex&&dest.mi===mealIndex?'selected':''}>${dest.label}</option>`).join('')}</select><button type="button" class="saved-plan-delete" data-remove="${dayIndex},${mealIndex},${itemIndex}" aria-label="Удалить блюдо">×</button></div>`).join('')}<button type="button" class="button button-light add-meal" data-add="${dayIndex},${mealIndex}">+ Добавить блюдо</button></div></article>`).join('')}</div></article>`).join('');
    document.querySelectorAll('[data-recipe]').forEach(select => select.onchange = () => { const [d,m,i] = select.dataset.recipe.split(',').map(Number); currentPlan.days[d].meals[m].items[i].recipe = recipes.find(recipe => String(recipe.id) === select.value); renderPlan(currentPlan); });
    document.querySelectorAll('[data-portions]').forEach(input => input.onchange = () => { const [d,m,i] = input.dataset.portions.split(',').map(Number), value = Number(input.value); if (value < .5 || value > 50) return; currentPlan.days[d].meals[m].items[i].portions = round(value); renderPlan(currentPlan); });
    document.querySelectorAll('[data-remove]').forEach(button => button.onclick = () => { const [d,m,i] = button.dataset.remove.split(',').map(Number); currentPlan.days[d].meals[m].items.splice(i,1); renderPlan(currentPlan); });
    document.querySelectorAll('[data-move]').forEach(select => select.onchange = () => { const [d,m,i] = select.dataset.move.split(',').map(Number), [toDay,toMeal] = select.value.split(',').map(Number); if (d === toDay && m === toMeal) return; const [item] = currentPlan.days[d].meals[m].items.splice(i,1); currentPlan.days[toDay].meals[toMeal].items.push(item); renderPlan(currentPlan); });
    document.querySelectorAll('[data-add]').forEach(button => button.onclick = () => { const [d,m] = button.dataset.add.split(',').map(Number); if (recipes.length) currentPlan.days[d].meals[m].items.push({recipe:recipes[0], portions:1}); renderPlan(currentPlan); });
    document.querySelector('#shopping-list').innerHTML = buildShoppingList(currentPlan).map(item => `<li>${esc(item)}</li>`).join('') || '<li>В рецептах не указаны ингредиенты.</li>';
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
    rotation++; renderPlan(compose(days,calories,people)); status.textContent = 'Рацион готов. Меняйте блюда, порции и состав приёмов пищи.';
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
  document.querySelector('#copy-shopping-list').addEventListener('click',async() => { try { await navigator.clipboard.writeText(buildShoppingList(currentPlan).map(item=>`• ${item}`).join('\n')); document.querySelector('#shopping-status').textContent='Список скопирован.'; } catch { document.querySelector('#shopping-status').textContent='Выделите список и скопируйте его вручную.'; } });
  renderSavedPlans();
  fetch('/api/user/profile',{credentials:'same-origin'}).then(response=>response.ok?response.json():null).then(profile=>{const calc=profile?.lastCalculation;if(!calc)return;const min=Number(calc.recommendedMin),max=Number(calc.recommendedMax),target=min>0&&max>=min?(min+max)/2:Number(calc.dailyCalories);if(target>=800&&target<=6000)document.querySelector('#daily-calories').value=Math.round(target);}).catch(()=>{});
  fetch('/api/recipes',{credentials:'same-origin'}).then(response=>{if(!response.ok)throw new Error('Не удалось загрузить каталог блюд.');return response.json();}).then(data=>{recipes=data.filter(recipe=>recipe&&Number(recipe.calories)>0);status.textContent=recipes.length?`Доступно блюд для меню: ${recipes.length}.`:'В каталоге пока нет блюд для составления плана.';const query=Number(new URLSearchParams(location.search).get('calories'));if(query>=800&&query<=6000)document.querySelector('#daily-calories').value=Math.round(query);}).catch(error=>{status.textContent=error.message;});
})();
