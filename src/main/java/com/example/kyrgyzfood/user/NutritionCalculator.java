package com.example.kyrgyzfood.user;

/** Расчёт ориентиров по формулам ТЗ. Это оценка, а не клиническое назначение рациона. */
public final class NutritionCalculator {
    private NutritionCalculator() {}

    public static NutritionDtos.CalculationResult calculate(NutritionDtos.CalculationRequest input) {
        double heightM = input.heightCm() / 100.0;
        double bmi = input.weightKg() / (heightM * heightM);
        double bmr = 10 * input.weightKg() + 6.25 * input.heightCm() - 5 * input.age()
                + (input.gender() == Gender.MALE ? 5 : -161);
        double activity = switch (input.activityLevel()) {
            case "LIGHT" -> 1.375;
            case "MODERATE" -> 1.55;
            case "HIGH" -> 1.725;
            case "VERY_HIGH" -> 1.9;
            default -> 1.2;
        };
        double maintenance = bmr * activity;

        int min;
        int max;
        switch (input.nutritionGoal()) {
            case "LOSE" -> {
                // Умеренный дефицит 500–750 ккал. Не опускаем ориентир ниже
                // консервативного диапазона 1200/1500 и не выше поддержания.
                double floor = input.gender() == Gender.FEMALE ? 1200 : 1500;
                min = (int) Math.round(Math.min(maintenance, Math.max(floor, maintenance - 750)));
                max = (int) Math.round(Math.min(maintenance, Math.max(floor, maintenance - 500)));
            }
            case "GAIN" -> {
                min = (int) Math.round(maintenance * 1.10);
                max = (int) Math.round(maintenance * 1.20);
            }
            default -> {
                min = (int) Math.round(maintenance * .95);
                max = (int) Math.round(maintenance * 1.05);
            }
        }

        int roundedBmi = (int) Math.round(bmi * 10);
        String category = bmi < 18.5 ? "Недостаточная масса" : bmi < 25 ? "Норма"
                : bmi < 30 ? "Избыточная масса" : "Ожирение";
        // Пищевой ориентир строится по диапазону для выбранной цели,
        // а не по калориям поддержания веса.
        int mealCalories = (int) Math.round(((min + max) / 2.0) * .30);
        return new NutritionDtos.CalculationResult(roundedBmi / 10.0, category,
                Math.round(bmr), Math.round(maintenance), min, max, mealCalories, input.nutritionGoal());
    }
}
