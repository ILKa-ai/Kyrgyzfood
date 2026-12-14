package com.example.kyrgyzfood.recipe;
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
        java.util.List<IngredientLine> ingredientItems
) {
    public record IngredientLine(Long ingredientId, String name, java.math.BigDecimal quantity, String unit, String note) {}
    public static RecipeResponse from(Recipe recipe) {
        var items = recipe.getIngredientItems().stream()
                .map(i -> new IngredientLine(i.getIngredient().getId(), i.getIngredient().getName(), i.getQuantity(), i.getUnit(), i.getNote())).toList();
        String ingredientText = items.isEmpty() ? recipe.getIngredients() : items.stream().map(i -> {
            if (i.quantity() == null) return i.note() == null || i.note().isBlank() ? i.name() : i.name() + " — " + i.note();
            return i.name() + " — " + i.quantity().stripTrailingZeros().toPlainString() + (i.unit() == null || i.unit().isBlank() ? "" : " " + i.unit());
        }).collect(java.util.stream.Collectors.joining("\n"));
        return new RecipeResponse(
                recipe.getId(), recipe.getName(), recipe.getCategory(), recipe.getImageUrl(),
                recipe.getDescription(), recipe.getCalories(), recipe.getCookingTime(),
                recipe.getServings(), ingredientText, recipe.getSteps(), items
        );
    }
}
