import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const chrome = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');
const source = name => readFileSync(new URL('../../main/resources/static/' + name, import.meta.url), 'utf8');

function setup() {
  const recipe = {id:1, name:'Каша', calories:200, servings:2, ingredients:'Рис — 70 г\nРис — 0,03 кг\nМолоко — 100 мл\nМолоко — 0,1 л'};
  recipe.totalCost = 22;
  recipe.costPerServing = 11;
  recipe.ingredientItems = [
    {name:'Рис', quantity:70, unit:'г', cost:7},
    {name:'Рис', quantity:0.03, unit:'кг', cost:3},
    {name:'Молоко', quantity:100, unit:'мл', cost:6},
    {name:'Молоко', quantity:0.1, unit:'л', cost:6}
  ];
  const profile = innerWidth > 800 ? {lastCalculation:{recommendedMin:1900, recommendedMax:2100}} : null;
  window.fetch = async url => ({
    ok:true, json:async () => url === '/api/recipes' ? [recipe] : url === '/api/user/profile' ? profile : []
  });
  Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text => window.copied = text}});
}

async function check() {
  const one = selector => document.querySelector(selector);
  const verify = (ok, message) => { if (!ok) throw Error(message); };
  const stats = () => [...document.querySelectorAll('dd')].map(el => el.textContent.replace(/\D/g,'')).join(',');
  one('#plan-days').value = 2;
  one('#plan-people').value = 3;
  one('#plan-budget').value = 659;
  one('#plan-form').requestSubmit();
  verify(one('#plan-status').textContent.includes('660 сом'), 'Недостаточный бюджет');
  one('#plan-budget').value = 660;
  one('#plan-form').requestSubmit();
  verify(one('#budget-total').textContent === '660 сом', 'Справочные цены');
  verify(one('#budget-limit').value === '660', 'Перенос лимита');
  verify(stats() === '4000,2000,1', 'Итоги за два дня');
  verify(one('.day-stat').textContent.includes('По цели'), 'Цель');
  verify(one('#plan-stats').textContent.includes('в пределах диапазона') === (innerWidth > 800), 'Профиль');
  verify(one('.print-dish').textContent.includes('Каша · порций на человека — 2,5'), 'Печатный текст');
  verify(document.documentElement.scrollWidth <= innerWidth, 'Ширина страницы');
  const setPrice = (input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input', {bubbles:true}));
  };
  const prices = document.querySelectorAll('.product-price');
  verify(prices.length === 2, 'Объединение массы и объёма');
  setPrice(one('#budget-limit'), 500);
  verify(prices[0].value === '60' && prices[1].value === '100', 'Цены за литр и килограмм');
  setPrice(prices[1], '');
  setPrice(prices[0], 60);
  verify(one('#budget-status').textContent.includes('1 из 2'), 'Неполный расчёт');
  setPrice(prices[1], 100);
  verify(one('#budget-total').textContent === '660 сом', 'Общая стоимость');
  verify(one('#budget-person').textContent === '220 сом', 'На человека');
  verify(one('#budget-status').textContent.includes('160 сом'), 'Превышение');
  setPrice(one('#budget-limit'), 700);
  verify(one('#budget-status').textContent.includes('40 сом'), 'Остаток');
  one('#plan-title').value = 'Мой тест';
  one('#shopping-list input').click();
  one('#copy-shopping-list').click();
  await Promise.resolve();
  verify(window.copied.replace(/\s/g,'') === '•Рис—3кг', 'Копирование с учётом числа людей');
  one('[data-move]').value = '1,0';
  one('[data-move]').onchange();
  verify(one('.day-stat').textContent.includes('−500'), 'Перенос');
  verify(one('#shopping-list input').checked, 'Сохранение отметки');
  one('[data-portions]').value = '1';
  one('[data-portions]').onchange();
  verify(!one('#shopping-list input').checked, 'Изменение количества');
  verify(one('#budget-total').textContent === '577,5 сом', 'Пересчёт стоимости');
  verify(stats() === '3500,1750,1', 'Пересчёт порций');
  if (innerWidth > 800) verify(one('#plan-stats').textContent.includes('ниже диапазона'), 'Сравнение');
  verify(one('#plan-title').value === 'Мой тест', 'Название');
  document.querySelectorAll('#shopping-list input[type=checkbox]').forEach(input => input.click());
  verify(one('#copy-shopping-list').disabled, 'Всё куплено');
  one('#reset-shopping').click();
  verify(!one('#shopping-list input:checked'), 'Сброс');
  while (one('[data-remove]')) one('[data-remove]').click();
  verify(stats() === '0,0,0' && one('#copy-shopping-list').disabled, 'Пустой план');
}

function setupKitchen() {
  window.timerNotes = [];
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function(time) {
    window.timerNotes.push(this.frequency.value);
    start.call(this, time);
  };
  const recipe = {id:1, name:'Каша', category:'Каши', calories:200, servings:2,
    ingredients:'Рис — 100 г', steps:'Промойте рис.\n\nВарите кашу.',
    imageUrl:'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='};
  window.fetch = async url => ({
    ok:true, json:async () => url === '/api/recipes' ? [recipe] : url === '/api/recipes/1' ? recipe : []
  });
}

async function checkKitchen() {
  const one = selector => document.querySelector(selector);
  const verify = (ok, message) => { if (!ok) throw Error(message); };
  one('.recipe-card').click();
  await new Promise(resolve => setTimeout(resolve, 0));
  one('#cook-open').click();
  verify(one('#kitchen').open && one('#cook-progress').textContent === 'Шаг 1 из 2', 'Первый шаг');
  one('#cook-minutes').value = 1;
  one('#cook-start').click();
  verify(one('#cook-clock').textContent === '1:00', 'Запуск');
  one('#cook-next').click();
  verify(one('#cook-step').textContent === 'Варите кашу.', 'Второй шаг');
  one('#cook-start').click();
  verify(one('#cook-start').textContent === 'Продолжить', 'Пауза');
  one('#cook-prev').click();
  one('#cook-start').click();
  const now = Date.now();
  Date.now = () => now + 61000;
  await new Promise(resolve => setTimeout(resolve, 350));
  verify(one('#cook-alert').textContent === 'Время вышло!', 'Завершение таймера');
  verify(window.timerNotes.join(',') === '660,880,1100', 'Один звуковой сигнал из трёх нот');
  one('#cook-timer').reset();
  verify(one('#cook-clock').textContent === '1:00', 'Сброс');
  one('#cook-next').click();
  one('#cook-next').click();
  verify(!one('#kitchen').open && one('#recipe-dialog').open, 'Возврат к рецепту');
}

for (const width of [390, 1280]) {
  test('Рацион при ширине ' + width, () => runPage('meal-plan.html', 'meal-plan.js', width, setup, check));
  test('Кухонный режим при ширине ' + width, () => runPage('index.html', 'app.js', width, setupKitchen, checkKitchen));
}

function runPage(pageName, script, width, prepare, verify) {
  const dir = mkdtempSync(join(tmpdir(), 'meal-test-'));
  try {
    const file = join(dir, 'plan.html');
    const page = source(pageName).replace(/<img[^>]*>/g,'').replace(/<link[^>]*>/g,'').split('<script')[0];
    writeFileSync(file, page + '<style>' + source('style.css') + '</style><script>(' + prepare +
      ')();</script><script>' + source(script) + '</script><script>onload = () => (' + verify +
      ')().then(() => document.body.textContent="PASS", err => document.body.textContent=err.stack)</script>');
    const html = execFileSync(chrome, ['--headless', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-gpu', '--no-first-run',
      '--user-data-dir=' + dir, '--window-size=' + width + ',900', '--virtual-time-budget=2000', '--dump-dom', pathToFileURL(file).href],
      {encoding:'utf8', timeout:20000, windowsHide:true, stdio:['ignore','pipe','pipe']});
    assert.match(html, /<body[^>]*>PASS<\/body>/, html.split('<body').pop().slice(0,350));
  } finally {
    rmSync(dir, {recursive:true, force:true, maxRetries:3});
  }
}
