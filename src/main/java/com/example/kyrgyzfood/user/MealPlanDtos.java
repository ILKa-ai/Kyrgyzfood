package com.example.kyrgyzfood.user;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

import java.time.Instant;

public final class MealPlanDtos {
    private MealPlanDtos() {}

    public record SaveRequest(@NotBlank @Size(max = 120) String title,
                              @Min(800) @Max(6000) int dailyCalories,
                              @Min(1) @Max(7) int daysCount,
                              @NotNull JsonNode plan) {}

    public record Response(Long id, String title, int dailyCalories, int daysCount,
                           Instant createdAt, Instant updatedAt, JsonNode plan) {}
}
