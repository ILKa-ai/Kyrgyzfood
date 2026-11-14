package com.example.kyrgyzfood.user;

import com.example.kyrgyzfood.auth.AuthDtos;
import com.example.kyrgyzfood.auth.AuthService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import com.example.kyrgyzfood.recipe.RecipeService;
import com.example.kyrgyzfood.recipe.RecipeResponse;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/user")
@PreAuthorize("hasAnyRole('USER', 'ADMIN')")
public class UserController {
    private final AuthService authService;
    private final AppUserRepository users;
    private final ObjectMapper mapper;
    private final RecipeService recipes;

    public UserController(AuthService authService, AppUserRepository users, ObjectMapper mapper, RecipeService recipes) {
        this.authService = authService;
        this.users = users;
        this.mapper = mapper;
        this.recipes = recipes;
    }

    @GetMapping("/profile")
    public NutritionDtos.ProfileResponse profile(Authentication authentication) throws Exception {
        AppUser user = authService.findByEmail(authentication.getName());
        return response(user);
    }

    @PutMapping("/profile")
    public NutritionDtos.ProfileResponse updateProfile(Authentication authentication, @RequestBody NutritionDtos.ProfileRequest request) throws Exception {
        validate(new NutritionDtos.CalculationRequest(request.gender(), request.age(), request.heightCm(), request.weightKg(), request.activityLevel(), request.nutritionGoal()));
        if (request.maxCookingTime() != null && (request.maxCookingTime() < 1 || request.maxCookingTime() > 600)) throw bad("Максимальное время должно быть от 1 до 600 минут");
        AppUser user = authService.findByEmail(authentication.getName());
        user.updateNutrition(request.gender(), request.age(), request.heightCm(), request.weightKg(), request.activityLevel(),
                request.nutritionGoal(), clean(request.preferredCategories()), clean(request.excludedIngredients()), request.maxCookingTime());
        return response(users.save(user));
    }

    @PostMapping("/calculate")
    public NutritionDtos.ProfileResponse calculate(Authentication authentication, @RequestBody NutritionDtos.CalculationRequest input) throws Exception {
        validate(input);
        double height = input.heightCm() / 100.0;
        double bmi = input.weightKg() / (height * height);
        double bmr = 10 * input.weightKg() + 6.25 * input.heightCm() - 5 * input.age() + (input.gender() == Gender.MALE ? 5 : -161);
        double factor = switch (input.activityLevel()) { case "LIGHT" -> 1.375; case "MODERATE" -> 1.55; case "HIGH" -> 1.725; case "VERY_HIGH" -> 1.9; default -> 1.2; };
        double daily = bmr * factor;
        int min = (int)Math.round(daily * (input.nutritionGoal().equals("LOSE") ? .80 : input.nutritionGoal().equals("GAIN") ? 1.10 : .95));
        int max = (int)Math.round(daily * (input.nutritionGoal().equals("LOSE") ? .90 : input.nutritionGoal().equals("GAIN") ? 1.20 : 1.05));
        var result = new NutritionDtos.CalculationResult(round(bmi, 1), bmi < 18.5 ? "Недостаточная масса" : bmi < 25 ? "Норма" : bmi < 30 ? "Избыточная масса" : "Ожирение", Math.round(bmr), Math.round(daily), min, max, (int)Math.round(daily * .30), input.nutritionGoal());
        AppUser user = authService.findByEmail(authentication.getName());
        user.updateNutrition(input.gender(), input.age(), input.heightCm(), input.weightKg(), input.activityLevel(), input.nutritionGoal(), user.getPreferredCategories(), user.getExcludedIngredients(), user.getMaxCookingTime());
        user.setLastCalculation(mapper.writeValueAsString(result));
        return response(users.save(user));
    }

    @GetMapping("/recommendations")
    public List<RecipeResponse> recommendations(Authentication authentication) {
        AppUser user = authService.findByEmail(authentication.getName());
        int target = 450;
        if (user.getLastCalculation() != null) {
            try { target = mapper.readTree(user.getLastCalculation()).path("mealCalories").asInt(target); } catch (Exception ignored) {}
        } else if ("MAINTAIN".equals(user.getNutritionGoal())) target = 500;
        else if ("GAIN".equals(user.getNutritionGoal())) target = 650;
        final int caloriesTarget = target;
        var excluded = tokens(user.getExcludedIngredients());
        var categories = tokens(user.getPreferredCategories());
        return recipes.list().stream()
                .filter(r -> user.getMaxCookingTime() == null || r.cookingTime() <= user.getMaxCookingTime())
                .filter(r -> excluded.stream().noneMatch(term -> (r.name()+" "+r.ingredients()+" "+r.description()).toLowerCase(Locale.ROOT).contains(term)))
                .filter(r -> categories.isEmpty() || categories.contains(r.category().toLowerCase(Locale.ROOT)))
                .sorted(java.util.Comparator.comparingInt(r -> Math.abs(r.calories() - caloriesTarget)))
                .limit(6).toList();
    }

    private NutritionDtos.ProfileResponse response(AppUser u) throws Exception {
        return new NutritionDtos.ProfileResponse(u.getName(), u.getEmail(), u.getRole().name(), u.getGender(), u.getAge(), u.getHeightCm(), u.getWeightKg(), u.getActivityLevel(), u.getNutritionGoal(), u.getPreferredCategories(), u.getExcludedIngredients(), u.getMaxCookingTime(), u.getLastCalculation() == null ? null : mapper.readTree(u.getLastCalculation()));
    }
    private void validate(NutritionDtos.CalculationRequest r) {
        if (r.gender() == null || r.age() == null || r.age() < 18 || r.age() > 80 || r.heightCm() == null || r.heightCm() < 100 || r.heightCm() > 250 || r.weightKg() == null || r.weightKg() < 30 || r.weightKg() > 300) throw bad("Проверьте пол, возраст (18–80), рост (100–250 см) и вес (30–300 кг)");
        if (r.activityLevel() == null || !List.of("LOW", "LIGHT", "MODERATE", "HIGH", "VERY_HIGH").contains(r.activityLevel())) throw bad("Выберите уровень физической активности");
        if (r.nutritionGoal() == null || !List.of("LOSE", "MAINTAIN", "GAIN").contains(r.nutritionGoal())) throw bad("Выберите цель питания");
    }
    private ResponseStatusException bad(String text) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, text); }
    private String clean(String value) { return value == null ? null : value.trim(); }
    private List<String> tokens(String value) { return value == null || value.isBlank() ? List.of() : java.util.Arrays.stream(value.split("[,;\\n]")).map(String::trim).filter(s -> !s.isEmpty()).map(s -> s.toLowerCase(Locale.ROOT)).toList(); }
    private double round(double value, int digits) { double p = Math.pow(10, digits); return Math.round(value * p) / p; }
}
