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
import org.springframework.web.bind.annotation.RequestParam;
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
        var result = NutritionCalculator.calculate(input);
        AppUser user = authService.findByEmail(authentication.getName());
        user.updateNutrition(input.gender(), input.age(), input.heightCm(), input.weightKg(), input.activityLevel(), input.nutritionGoal(), user.getPreferredCategories(), user.getExcludedIngredients(), user.getMaxCookingTime());
        user.setLastCalculation(mapper.writeValueAsString(result));
        return response(users.save(user));
    }

    @GetMapping("/recommendations")
    public List<RecipeResponse> recommendations(Authentication authentication, @RequestParam(defaultValue = "0") int offset,
                                                @RequestParam(defaultValue = "ANY") String occasion,
                                                @RequestParam(required = false) java.math.BigDecimal budget) {
        if (budget != null && budget.signum() < 0) throw bad("Бюджет должен быть неотрицательным");
        AppUser user = authService.findByEmail(authentication.getName());
        String goal = user.getNutritionGoal();
        if (!List.of("ANY", "FAMILY", "FRIENDS").contains(occasion)) throw bad("Выберите повод для подбора блюд");
        int target = "MAINTAIN".equals(goal) ? 500 : "GAIN".equals(goal) ? 650 : 400;
        if (user.getLastCalculation() != null) {
            try {
                var calculation = mapper.readTree(user.getLastCalculation());
                if (goal != null && goal.equals(calculation.path("goal").asText())) target = calculation.path("mealCalories").asInt(target);
            } catch (Exception ignored) {}
        }
        final int caloriesTarget = target;
        var excluded = tokens(user.getExcludedIngredients());
        var categories = tokens(user.getPreferredCategories());
        var candidates = recipes.list().stream()
                .filter(r -> budget == null || (r.costPerServing() != null && r.costPerServing().compareTo(budget) <= 0))
                .filter(r -> user.getMaxCookingTime() == null || r.cookingTime() <= user.getMaxCookingTime())
                .filter(r -> excluded.stream().noneMatch(term -> (r.name()+" "+r.ingredients()+" "+r.description()).toLowerCase(Locale.ROOT).contains(term)))
                .filter(r -> categories.isEmpty() || categories.contains(r.category().toLowerCase(Locale.ROOT)))
                .filter(r -> goal == null || !"LOSE".equals(goal) || r.calories() <= 450)
                .filter(r -> goal == null || !"MAINTAIN".equals(goal) || (r.calories() >= 300 && r.calories() <= 700))
                .filter(r -> goal == null || !"GAIN".equals(goal) || r.calories() >= 600)
                .sorted(java.util.Comparator.<RecipeResponse>comparingInt(r -> occasionScore(r, occasion)).reversed()
                        .thenComparingInt(r -> Math.abs(r.calories() - caloriesTarget)).thenComparing(RecipeResponse::name))
                .toList();
        if (offset < 0) throw bad("Смещение списка не может быть отрицательным");
        return candidates.stream().skip(offset).limit(6).toList();
    }

    private int occasionScore(RecipeResponse recipe, String occasion) {
        if ("ANY".equals(occasion)) return 0;
        String text = (recipe.name()+" "+recipe.category()+" "+recipe.description()).toLowerCase(Locale.ROOT);
        int score = recipe.servings() != null && recipe.servings() >= 4 ? 2 : 0;
        if ("FAMILY".equals(occasion)) {
            if (List.of("плов", "бешбармак", "куурдак", "манты", "лагман", "горяч", "основн", "втор").stream().anyMatch(text::contains)) score += 3;
        } else if ("FRIENDS".equals(occasion)) {
            if (List.of("закуск", "салат", "выпеч", "самса", "боорсок", "слад", "десерт", "напит", "чай", "пирог").stream().anyMatch(text::contains)) score += 3;
            if (List.of("плов", "бешбармак", "манты", "куурдак").stream().anyMatch(text::contains)) score += 1;
        }
        return score;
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
}
