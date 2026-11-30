package com.example.kyrgyzfood.recipe;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class RecipeService {
    private final RecipeRepository recipes;
    private final IngredientRepository ingredients;
    private final CategoryRepository categories;

    public RecipeService(RecipeRepository recipes, IngredientRepository ingredients, CategoryRepository categories) {
        this.recipes = recipes;
        this.ingredients = ingredients;
        this.categories = categories;
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> list() {
        return recipes.findAllByOrderByIdAsc().stream().map(RecipeResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public RecipeResponse get(Long id) {
        Recipe recipe = recipes.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Рецепт не найден"));
        return RecipeResponse.from(recipe);
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public RecipeResponse create(RecipeRequest request) {
        String category = request.category().trim(); categories.findByNameIgnoreCase(category).orElseGet(() -> categories.save(new Category(category)));
        Recipe recipe = new Recipe(request.name().trim(), category, request.imageUrl().trim(),
                request.description().trim(), request.calories(), request.cookingTime(), request.servings(),
                "", request.steps().trim());
        recipes.save(recipe);
        List<RecipeIngredient> items = resolveItems(recipe, request);
        recipe.updateDetails(request.name().trim(), category, request.imageUrl().trim(), request.description().trim(),
                request.calories(), request.cookingTime(), request.servings(), ingredientText(items), request.steps().trim());
        recipe.setIngredientItems(items);
        return RecipeResponse.from(recipes.save(recipe));
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public RecipeResponse update(Long id, RecipeRequest request) {
        Recipe recipe = recipes.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Рецепт не найден"));
        String category = request.category().trim(); categories.findByNameIgnoreCase(category).orElseGet(() -> categories.save(new Category(category)));
        List<RecipeIngredient> items = resolveItems(recipe, request);
        recipe.updateDetails(request.name().trim(), category, request.imageUrl().trim(),
                request.description().trim(), request.calories(), request.cookingTime(), request.servings(),
                ingredientText(items), request.steps().trim());
        recipe.setIngredientItems(items);
        return RecipeResponse.from(recipes.save(recipe));
    }

    private List<RecipeIngredient> resolveItems(Recipe recipe, RecipeRequest request) {
        List<RecipeIngredientRequest> rows = request.ingredientItems();
        if (rows.size() > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Укажите не более 100 ингредиентов");
        if (rows.stream().map(RecipeIngredientRequest::ingredientId).distinct().count() != rows.size()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ингредиент нельзя добавить в блюдо дважды");
        return java.util.stream.IntStream.range(0, rows.size()).mapToObj(pos -> {
            var row = rows.get(pos);
            var ingredient = ingredients.findById(row.ingredientId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Выбранный ингредиент не найден"));
            return new RecipeIngredient(recipe, ingredient, row.quantity(), clean(row.unit()), clean(row.note()), pos);
        }).toList();
    }
    private static String ingredientText(List<RecipeIngredient> items) {
        return items.stream().map(item -> item.getIngredient().getName() + " — " +
                (item.getQuantity() == null ? item.getNote() : item.getQuantity().stripTrailingZeros().toPlainString() +
                        (item.getUnit() == null || item.getUnit().isBlank() ? "" : " " + item.getUnit())))
                .collect(Collectors.joining("\n"));
    }
    private static String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(Long id) {
        if (!recipes.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Рецепт не найден");
        recipes.deleteById(id);
    }
}
