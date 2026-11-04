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
        String steps
) {
    static RecipeResponse from(Recipe recipe) {
        return new RecipeResponse(
                recipe.getId(), recipe.getName(), recipe.getCategory(), recipe.getImageUrl(),
                recipe.getDescription(), recipe.getCalories(), recipe.getCookingTime(),
                recipe.getServings(), recipe.getIngredients(), recipe.getSteps()
        );
    }
}
