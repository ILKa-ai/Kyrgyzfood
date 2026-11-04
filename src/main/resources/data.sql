-- Idempotent seed data loaded into the configured kyrgyzfood database.

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Бешбармак','Мясные блюда','https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85','Домашняя лапша с отварной бараниной и ароматным бульоном.',560,150,6,'Баранина — 1,2 кг; Мука — 500 г; Яйцо — 1 шт.; Лук — 3 шт.; Соль и перец — по вкусу','Отварите мясо до мягкости. Замесите тесто и дайте отдохнуть 20 минут. Раскатайте и нарежьте ромбами. Сварите лапшу в бульоне, подавайте с мясом и луком.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Бешбармак');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Лагман','Первые блюда','https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1000&q=85','Тянутая лапша с мясом и густой овощной подливой.',480,90,4,'Говядина — 500 г; Лапша — 400 г; Перец сладкий — 2 шт.; Редька — 200 г; Томаты — 2 шт.; Лук — 2 шт.','Нарежьте мясо и овощи. Обжарьте мясо, добавьте овощи. Влейте воду и тушите 45 минут. Отварите лапшу и подавайте с подливой.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Лагман');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Плов по-кыргызски','Вторые блюда','https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=1000&q=85','Рассыпчатый рис с бараниной, морковью и пряностями.',620,100,6,'Рис — 600 г; Баранина — 700 г; Морковь — 500 г; Лук — 2 шт.; Чеснок — 1 головка; Зира — 1 ч. л.','Промойте рис. Обжарьте мясо с луком, добавьте морковь и специи. Влейте горячую воду и тушите зирвак. Добавьте рис и чеснок, готовьте под крышкой.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Плов по-кыргызски');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Манты','Мучные блюда','https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1000&q=85','Паровые мешочки из теста с начинкой из мяса и лука.',390,75,5,'Мука — 600 г; Говядина — 500 г; Лук — 400 г; Вода — 250 мл; Масло — 2 ст. л.; Соль — по вкусу','Замесите плотное тесто. Мелко нарежьте мясо и лук. Раскатайте тесто, добавьте начинку и сформируйте манты. Готовьте на пару 40 минут.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Манты');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Самсы с мясом','Выпечка','https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1000&q=85','Слоёная выпечка с мясной начинкой и луком.',340,80,8,'Слоёное тесто — 800 г; Говядина — 400 г; Лук — 3 шт.; Яйцо — 1 шт.; Кунжут — 1 ст. л.; Зира — ½ ч. л.','Смешайте мелко нарезанные мясо, лук и специи. Разделите тесто на квадраты и выложите начинку. Сформируйте треугольники, смажьте яйцом. Выпекайте при 200 °C около 30 минут.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Самсы с мясом');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Боорсоки','Выпечка','https://images.unsplash.com/photo-1608198093002-ad4e005484f1?auto=format&fit=crop&w=1000&q=85','Золотистые кусочки дрожжевого теста к чаю и праздничному столу.',290,60,8,'Мука — 600 г; Молоко — 250 мл; Дрожжи — 7 г; Сахар — 1 ст. л.; Соль — ½ ч. л.; Масло для жарки — 500 мл','Растворите дрожжи и сахар в тёплом молоке. Добавьте муку и соль, оставьте тесто на 40 минут. Раскатайте и нарежьте ромбами. Обжарьте до золотистого цвета.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Боорсоки');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Куурдак','Мясные блюда','https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=85','Домашнее жаркое из мяса, картофеля и лука.',530,70,4,'Баранина — 700 г; Картофель — 600 г; Лук — 3 шт.; Масло — 2 ст. л.; Чеснок — 2 зубчика; Соль и перец — по вкусу','Нарежьте мясо и обжарьте в казане. Добавьте лук и готовьте до мягкости. Положите картофель и чеснок. Тушите под крышкой до готовности картофеля.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Куурдак');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Шорпо','Первые блюда','https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85','Наваристый бульон с бараниной, картофелем и зеленью.',280,120,6,'Баранина на кости — 900 г; Картофель — 500 г; Морковь — 2 шт.; Лук — 2 шт.; Зелень — 1 пучок; Соль — по вкусу','Залейте мясо холодной водой и доведите до кипения. Снимите пену и варите 90 минут. Добавьте овощи и готовьте до мягкости. Подавайте с зеленью.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Шорпо');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Курут','Закуски','https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?auto=format&fit=crop&w=1000&q=85','Традиционные сушёные шарики из солёного кисломолочного продукта.',110,30,6,'Сузьмо — 500 г; Соль — 1 ч. л.; Сушёные травы — по желанию','Посолите сузьмо и перемешайте. Сформируйте небольшие шарики. Разложите на чистой ткани. Сушите в проветриваемом месте 2–3 дня.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Курут');

-- Выполнить один раз после запуска приложения: таблица recipes создаётся JPA.
INSERT INTO recipes (name, category, image_url, description, calories, cooking_time, servings, ingredients, steps)
SELECT 'Максым','Напитки','https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=1000&q=85','Освежающий традиционный напиток из злаков с лёгкой кислинкой.',85,45,6,'Талкан — 150 г; Вода — 2 л; Айран — 300 мл; Соль — ½ ч. л.; Дрожжи — 3 г','Разведите талкан в холодной воде. Влейте смесь в кипящую воду и варите 15 минут. Остудите до тёплого состояния. Добавьте айран и дрожжи, оставьте для брожения.' WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE name = 'Максым');

