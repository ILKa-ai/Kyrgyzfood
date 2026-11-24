package com.example.kyrgyzfood.user;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class NutritionCalculatorTest {
    @Test
    void usesWeightLossTargetForDailyAndMealRecommendationsAtHighWeight() {
        var input = new NutritionDtos.CalculationRequest(Gender.MALE, 35, 180, 200.0, "LOW", "LOSE");

        var result = NutritionCalculator.calculate(input);

        assertEquals(61.7, result.bmi(), .1);
        assertEquals(2955, result.basalMetabolism());
        assertEquals(3546, result.dailyCalories());
        assertEquals(2796, result.recommendedMin());
        assertEquals(3046, result.recommendedMax());
        assertEquals(876, result.mealCalories());
        assertTrue(result.recommendedMax() < result.dailyCalories());
    }

    @Test
    void calculationStaysCoherentAcrossSexActivityAndGoalCombinations() {
        String[] activityLevels = {"LOW", "LIGHT", "MODERATE", "HIGH", "VERY_HIGH"};
        String[] goals = {"LOSE", "MAINTAIN", "GAIN"};
        for (Gender gender : Gender.values()) {
            for (String activity : activityLevels) {
                for (String goal : goals) {
                    var input = new NutritionDtos.CalculationRequest(gender, 42, 170, 145.0, activity, goal);
                    var result = NutritionCalculator.calculate(input);
                    assertTrue(result.bmi() > 0);
                    assertTrue(result.basalMetabolism() > 0);
                    assertTrue(result.dailyCalories() > 0);
                    assertTrue(result.recommendedMin() > 0);
                    assertTrue(result.recommendedMin() <= result.recommendedMax(), gender + " " + activity + " " + goal);
                    assertEquals(Math.round(((result.recommendedMin() + result.recommendedMax()) / 2.0) * .30), result.mealCalories());
                    if ("LOSE".equals(goal)) assertTrue(result.recommendedMax() <= result.dailyCalories());
                }
            }
        }
    }

    @Test
    void handlesInputBoundaryCombinationsForBothSexesAndAllGoals() {
        for (Gender gender : Gender.values()) {
            for (String goal : new String[]{"LOSE", "MAINTAIN", "GAIN"}) {
                for (var values : new Object[][]{{18, 100, 30.0}, {80, 250, 300.0}}) {
                    var input = new NutritionDtos.CalculationRequest(gender, (int) values[0], (int) values[1], (double) values[2], "VERY_HIGH", goal);
                    var result = NutritionCalculator.calculate(input);
                    assertTrue(Double.isFinite(result.bmi()));
                    assertTrue(result.recommendedMin() <= result.recommendedMax());
                    assertTrue(result.mealCalories() > 0);
                }
            }
        }
    }

    @Test
    void classifiesBmiAtWhoCutoffs() {
        assertEquals("Недостаточная масса", calculateBmi(73.6).bmiCategory());
        assertEquals("Норма", calculateBmi(74.0).bmiCategory());
        assertEquals("Норма", calculateBmi(99.6).bmiCategory());
        assertEquals("Избыточная масса", calculateBmi(100.0).bmiCategory());
        assertEquals("Избыточная масса", calculateBmi(119.6).bmiCategory());
        assertEquals("Ожирение", calculateBmi(120.0).bmiCategory());
    }

    private NutritionDtos.CalculationResult calculateBmi(double weightKg) {
        return NutritionCalculator.calculate(new NutritionDtos.CalculationRequest(
                Gender.FEMALE, 30, 200, weightKg, "LOW", "MAINTAIN"));
    }
}
