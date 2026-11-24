const recommendationGrid = document.querySelector('#recommendation-grid');
const recommendationStatus = document.querySelector('#recommendation-status');
let recommendationOffset = 0;

function recommendationEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

async function loadRecommendationPage(showMore = false) {
  if (showMore) recommendationOffset = recommendationOffset === 0 ? 6 : 0;
  const variantsButton = document.querySelector('#reload-recommendations');
  variantsButton.disabled = true;
  recommendationStatus.textContent = showMore ? 'Ищем другие подходящие блюда…' : 'Подбираем блюда…';
  recommendationGrid.innerHTML = '';
  try {
    const response = await fetch(`/api/user/recommendations?offset=${recommendationOffset}`, { credentials: 'same-origin' });
    if (response.status === 401 || response.status === 403) {
      recommendationStatus.innerHTML = 'Чтобы получить персональный подбор, <a href="/account.html">войдите в личный кабинет</a>.';
      return;
    }
    if (!response.ok) throw new Error('Не удалось получить рекомендации. Попробуйте ещё раз.');
    const recipes = await response.json();
    if (!recipes.length) {
      recommendationStatus.textContent = 'Других подходящих блюд нет. Измените параметры или вернитесь к лучшим совпадениям.';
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
        <h2>${recommendationEscape(recipe.name)}</h2><p>${recommendationEscape(recipe.description)}</p>
        <div class="recommendation-stats"><span>${recipe.calories} ккал / порция</span><span>${recipe.cookingTime} мин</span></div>
        <details><summary>Состав блюда</summary><p>${recommendationEscape(recipe.ingredients).replace(/\n/g, '<br>')}</p></details>
      </div></article>`).join('');
  } catch (error) {
    recommendationStatus.textContent = error.message || 'Не удалось получить рекомендации.';
    variantsButton.disabled = false;
  }
}

document.querySelector('#reload-recommendations')?.addEventListener('click', () => loadRecommendationPage(true));
loadRecommendationPage();
