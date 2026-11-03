package com.example.kyrgyzfood.recipe;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@Service
public class RecipeService {
    private final RecipeRepository recipes;

    public RecipeService(RecipeRepository recipes) {
        this.recipes = recipes;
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
        Recipe recipe = new Recipe(request.name().trim(), request.category().trim(), request.imageUrl().trim(),
                request.description().trim(), request.calories(), request.cookingTime(), request.servings(),
                request.ingredients().trim(), request.steps().trim());
        return RecipeResponse.from(recipes.save(recipe));
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public RecipeResponse update(Long id, RecipeRequest request) {
        Recipe recipe = recipes.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Рецепт не найден"));
        recipe.updateDetails(request.name().trim(), request.category().trim(), request.imageUrl().trim(),
                request.description().trim(), request.calories(), request.cookingTime(), request.servings(),
                request.ingredients().trim(), request.steps().trim());
        return RecipeResponse.from(recipes.save(recipe));
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(Long id) {
        if (!recipes.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Рецепт не найден");
        recipes.deleteById(id);
    }
}
