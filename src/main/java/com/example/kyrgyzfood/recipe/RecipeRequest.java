package com.example.kyrgyzfood.recipe;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record RecipeRequest(
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Size(max = 80) String category,
        @NotBlank @Size(max = 500) String imageUrl,
        @NotBlank @Size(max = 1000) String description,
        @Positive int calories,
        @Positive int cookingTime,
        @Positive int servings,
        @NotBlank String ingredients,
        @NotBlank String steps
) {}
