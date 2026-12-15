package com.example.kyrgyzfood.recipe;
import java.math.BigDecimal;
import java.math.RoundingMode;

public record RecipeResponse(
        Long id,
        String name,
        String category,
        String imageUrl,
        String description,
        Integer calories,
        Integer cookingTime,
        Integer servings,
        String ingredients,
        String steps,
        java.util.List<IngredientLine> ingredientItems,
        BigDecimal totalCost, BigDecimal costPerServing
) {
    public record IngredientLine(Long ingredientId, String name, BigDecimal quantity, String unit, String note,
                                 BigDecimal price, String priceUnit, BigDecimal cost) {}
    public static RecipeResponse from(Recipe recipe) {
        var items = recipe.getIngredientItems().stream()
                .map(i -> new IngredientLine(i.getIngredient().getId(), i.getIngredient().getName(), i.getQuantity(), i.getUnit(), i.getNote(),
                        i.getIngredient().getPrice(), i.getIngredient().getPriceUnit(), IngredientPricing.cost(i))).toList();
        String ingredientText = items.isEmpty() ? recipe.getIngredients() : items.stream().map(i -> {
            if (i.quantity() == null) return i.note() == null || i.note().isBlank() ? i.name() : i.name() + " — " + i.note();
            return i.name() + " — " + i.quantity().stripTrailingZeros().toPlainString() + (i.unit() == null || i.unit().isBlank() ? "" : " " + i.unit());
        }).collect(java.util.stream.Collectors.joining("\n"));
        BigDecimal total = items.isEmpty() || items.stream().anyMatch(i -> i.cost() == null) ? null
                : items.stream().map(IngredientLine::cost).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal perServing = total == null ? null
                : total.divide(BigDecimal.valueOf(recipe.getServings()), 2, RoundingMode.HALF_UP);
        return new RecipeResponse(
                recipe.getId(), recipe.getName(), recipe.getCategory(), recipe.getImageUrl(),
                recipe.getDescription(), recipe.getCalories(), recipe.getCookingTime(),
                recipe.getServings(), ingredientText, recipe.getSteps(), items, total, perServing
        );
    }
}
