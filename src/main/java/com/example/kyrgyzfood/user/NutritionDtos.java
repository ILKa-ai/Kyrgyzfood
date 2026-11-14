package com.example.kyrgyzfood.user;

import tools.jackson.databind.JsonNode;

public final class NutritionDtos {
    private NutritionDtos() {}
    public record ProfileResponse(String name, String email, String role, Gender gender, Integer age, Integer heightCm,
                                  Double weightKg, String activityLevel, String nutritionGoal, String preferredCategories,
                                  String excludedIngredients, Integer maxCookingTime, JsonNode lastCalculation) {}
    public record ProfileRequest(Gender gender, Integer age, Integer heightCm, Double weightKg, String activityLevel,
                                 String nutritionGoal, String preferredCategories, String excludedIngredients, Integer maxCookingTime) {}
    public record CalculationRequest(Gender gender, Integer age, Integer heightCm, Double weightKg, String activityLevel, String nutritionGoal) {}
    public record CalculationResult(double bmi, String bmiCategory, double basalMetabolism, double dailyCalories,
                                    int recommendedMin, int recommendedMax, int mealCalories, String goal) {}
}
