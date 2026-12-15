const recommendationGrid = document.querySelector('#recommendation-grid');
const recommendationStatus = document.querySelector('#recommendation-status');
const budgetInput = document.querySelector('#recommendation-budget');
let latestRequest;
let recommendationOffset = 0;
let favoriteIds = new Set();

function recommendationEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

async function loadRecommendationPage(showMore = false) {
  latestRequest?.abort();
  latestRequest = new AbortController();
  if (!budgetInput.reportValidity()) return;
  if (showMore) recommendationOffset = recommendationOffset === 0 ? 6 : 0;
  const variantsButton = document.querySelector('#reload-recommendations');
  variantsButton.disabled = true;
  recommendationStatus.textContent = showMore ? 'Ищем другие подходящие блюда…' : 'Подбираем блюда…';
  recommendationGrid.innerHTML = '';
  try {
    const occasion = document.querySelector('#recommendation-occasion').value;
    const query = new URLSearchParams({offset:recommendationOffset, occasion});
    if (budgetInput.value) query.set('budget', budgetInput.value);
    const response = await fetch('/api/user/recommendations?' + query, { signal: latestRequest.signal, credentials: 'same-origin' });
    if (response.status === 401 || response.status === 403) {
      recommendationStatus.innerHTML = 'Чтобы получить персональный подбор, <a href="/account.html">войдите в личный кабинет</a>.';
      return;
    }
    if (!response.ok) throw new Error('Не удалось получить рекомендации. Попробуйте ещё раз.');
    const recipes = await response.json();
    if (!recipes.length) {
      recommendationStatus.textContent = !recommendationOffset && budgetInput.value ? 'Нет подходящих блюд. Увеличьте бюджет или измените предпочтения.' : 'Других подходящих блюд нет. Измените параметры или вернитесь к лучшим совпадениям.';
      variantsButton.textContent = 'Вернуться к лучшим совпадениям';
      variantsButton.disabled = recommendationOffset === 0;
      return;
    }
    recommendationStatus.textContent = `Подобрали блюд: ${recipes.length}`;
    variantsButton.textContent = recommendationOffset === 0 ? 'Другие варианты' : 'Вернуться к лучшим совпадениям';
    variantsButton.disabled = recommendationOffset === 0 && recipes.length < 6;
    recommendationGrid.innerHTML = recipes.map((recipe) => `<article class="recommendation-card">
      <img src="${recommendationEscape(recipe.imageUrl)}" alt="${recommendationEscape(recipe.name)}" loading="lazy">
      <div class="recommendation-card-body"><span class="recipe-category">${recommendationEscape(recipe.category)}</span>
        <div class="recommendation-card-title"><h2>${recommendationEscape(recipe.name)}</h2><button class="favorite-toggle${favoriteIds.has(recipe.id) ? ' active' : ''}" type="button" data-favorite="${recipe.id}" aria-pressed="${favoriteIds.has(recipe.id)}" aria-label="${favoriteIds.has(recipe.id) ? 'Убрать из избранного' : 'Добавить в избранное'}">${favoriteIds.has(recipe.id) ? '♥' : '♡'}</button></div><p>${recommendationEscape(recipe.description)}</p>
        <div class="recommendation-stats"><span>${recipe.calories} ккал / порция</span><span>${recipe.cookingTime} мин</span></div>
        <p class="dish-price">${recipe.costPerServing == null ? 'Цена уточняется' : '≈ ' + recipe.costPerServing.toLocaleString('ru-RU') + ' сом за порцию'}</p>
        <details><summary>Состав блюда</summary><p>${recommendationEscape(recipe.ingredients).replace(/\n/g, '<br>')}</p></details>
      </div></article>`).join('');
    recommendationGrid.querySelectorAll('[data-favorite]').forEach(button => button.addEventListener('click', async () => {
      const id = Number(button.dataset.favorite), wasFavorite = favoriteIds.has(id);
      try {
        const csrf = await fetch('/api/auth/csrf', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null);
        const headers = csrf ? { [csrf.headerName]: csrf.token } : {};
        const result = await fetch(`/api/user/favorites/${id}`, { method: wasFavorite ? 'DELETE' : 'POST', credentials: 'same-origin', headers });
        if (!result.ok) throw new Error(result.status === 401 ? 'Войдите в аккаунт, чтобы использовать избранное.' : 'Не удалось обновить избранное.');
        if (wasFavorite) favoriteIds.delete(id); else favoriteIds.add(id);
        button.classList.toggle('active', !wasFavorite); button.setAttribute('aria-pressed', String(!wasFavorite));
        button.setAttribute('aria-label', wasFavorite ? 'Добавить в избранное' : 'Убрать из избранного'); button.textContent = wasFavorite ? '♡' : '♥';
      } catch (error) { recommendationStatus.textContent = error.message; }
    }));
  } catch (error) {
    if (error.name === 'AbortError') return;
    recommendationStatus.textContent = error.message || 'Не удалось получить рекомендации.';
    variantsButton.disabled = false;
  }
}

budgetInput.addEventListener('input', () => {
  recommendationOffset = 0;
  loadRecommendationPage();
});
document.querySelector('#reload-recommendations')?.addEventListener('click', () => loadRecommendationPage(true));
document.querySelector('#recommendation-occasion')?.addEventListener('change', () => { recommendationOffset = 0; loadRecommendationPage(); });
fetch('/api/user/favorites', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : []).then(items => { favoriteIds = new Set(items.map(r => r.id)); loadRecommendationPage(); }).catch(() => loadRecommendationPage());
