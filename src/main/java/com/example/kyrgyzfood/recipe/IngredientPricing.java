package com.example.kyrgyzfood.recipe;

import java.math.BigDecimal;
import java.util.Locale;

final class IngredientPricing {
    private IngredientPricing() {}

    // Примерные стартовые цены в сомах. Введённые администратором значения имеют приоритет.
    static void initialize(Ingredient ingredient) {
        if (ingredient.getPrice() != null) return;
        var rate = switch (ingredient.getName().toLowerCase(Locale.ROOT).trim()) {
            case "баранина" -> new Rate(885, "кг");
            case "баранина на кости" -> new Rate(780, "кг");
            case "говядина" -> new Rate(840, "кг");
            case "баранья печень" -> new Rate(380, "кг");
            case "курдючный жир" -> new Rate(550, "кг");
            case "очищенная оболочка для колбасы" -> new Rate(65, "м");
            case "куриное филе" -> new Rate(480, "кг");
            case "форель" -> new Rate(650, "кг");
            case "мука", "пшеничная мука" -> new Rate(60, "кг");
            case "рис" -> new Rate(154, "кг");
            case "лапша" -> new Rate(155, "кг");
            case "слоёное тесто" -> new Rate(240, "кг");
            case "талкан" -> new Rate(175, "кг");
            case "крахмал" -> new Rate(190, "кг");
            case "яйцо", "яйца" -> new Rate(14, "шт.");
            case "лук" -> new Rate(50, "кг");
            case "картофель" -> new Rate(47, "кг");
            case "морковь" -> new Rate(55, "кг");
            case "помидоры", "томаты" -> new Rate(155, "кг");
            case "капуста" -> new Rate(45, "кг");
            case "редька" -> new Rate(65, "кг");
            case "редис" -> new Rate(130, "кг");
            case "огурец" -> new Rate(160, "кг");
            case "перец сладкий" -> new Rate(35, "шт.");
            case "острый перец" -> new Rate(15, "шт.");
            case "зелень" -> new Rate(25, "пучок");
            case "чеснок" -> new Rate(250, "кг");
            case "лимон" -> new Rate(35, "шт.");
            case "соль" -> new Rate(30, "кг");
            case "соль и перец" -> new Rate(3, "рецепт");
            case "чеснок и перец", "сушёные травы" -> new Rate(6, "рецепт");
            case "зира", "кориандр" -> new Rate(5, "ч. л.");
            case "кунжут" -> new Rate(8, "ст. л.");
            case "масло", "масло растительное", "масло для жарки" -> new Rate(190, "л");
            case "масло сливочное", "сливочное масло" -> new Rate(900, "кг");
            case "уксус" -> new Rate(85, "л");
            case "молоко" -> new Rate(80, "л");
            case "айран" -> new Rate(100, "л");
            case "кымыз" -> new Rate(180, "л");
            case "каймак" -> new Rate(500, "кг");
            case "сузьмо" -> new Rate(260, "кг");
            case "сахар" -> new Rate(86, "кг");
            case "мёд" -> new Rate(650, "кг");
            case "дрожжи" -> new Rate(1200, "кг");
            case "лепёшка" -> new Rate(30, "шт.");
            case "бульон" -> new Rate(60, "л");
            case "вода", "холодная вода" -> new Rate(1, "л");
            case "лёд" -> new Rate(2, "рецепт");
            default -> new Rate(10, "рецепт");
        };
        ingredient.setPrice(BigDecimal.valueOf(rate.price()), rate.unit());
    }

    private record Rate(int price, String unit) {}

    static BigDecimal cost(RecipeIngredient line) {
        Ingredient ingredient = line.getIngredient();
        if (ingredient.getPrice() == null) return null;
        if ("рецепт".equals(ingredient.getPriceUnit())) return ingredient.getPrice();
        String unit = line.getUnit() == null ? "" : line.getUnit().toLowerCase(Locale.ROOT)
                .replace(" по желанию", "").trim();
        String name = ingredient.getName().toLowerCase(Locale.ROOT);
        if (line.getQuantity() == null) {
            if ("пучок".equals(ingredient.getPriceUnit())) return ingredient.getPrice().multiply(new BigDecimal("0.25"));
            if ("соль".equals(name) && "кг".equals(ingredient.getPriceUnit())) return ingredient.getPrice().multiply(new BigDecimal("0.005"));
            return null;
        }
        BigDecimal amount = line.getQuantity();
        String base = ingredient.getPriceUnit();
        if (base.equalsIgnoreCase(unit)) return ingredient.getPrice().multiply(amount);
        // Масса в граммах или объём в миллилитрах на одну указанную в рецепте единицу.
        int factor = switch (base) {
            case "л" -> switch (unit) {
                case "мл" -> 1;
                case "ст. л." -> 15;
                case "ч. л." -> 5;
                default -> 0;
            };
            case "кг" -> switch (unit) {
                case "г", "гр", "г." -> 1;
                case "шт.", "шт" -> switch (name) {
                    case "лук", "морковь" -> 100;
                    case "картофель", "томаты", "помидоры", "огурец" -> 150;
                    default -> 0;
                };
                case "головка" -> 50;
                case "зубчик", "зубчика", "зубчиков" -> 5;
                case "ст. л." -> "мёд".equals(name) ? 21 : 15;
                case "ч. л." -> "мёд".equals(name) ? 7 : 5;
                default -> 0;
            };
            default -> 0;
        };
        if (factor == 0) return null;
        return ingredient.getPrice().multiply(amount).multiply(BigDecimal.valueOf(factor)).movePointLeft(3);
    }
}
