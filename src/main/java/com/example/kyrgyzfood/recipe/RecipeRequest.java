package com.example.kyrgyzfood.recipe;

import jakarta.validation.constraints.*;
import jakarta.validation.Valid;
import java.util.List;

public record RecipeRequest(
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Size(max = 80) String category,
        @NotBlank @Size(max = 500) String imageUrl,
        @NotBlank @Size(max = 1000) String description,
        @Positive int calories,
        @Positive int cookingTime,
        @Positive int servings,
        @NotEmpty @Size(max = 100) List<@NotNull @Valid RecipeIngredientRequest> ingredientItems,
        @NotBlank String steps
) {}
