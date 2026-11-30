package com.example.kyrgyzfood.recipe;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCatalogController {
    public record NameRequest(@NotBlank @Size(max=150) String name) {}
    public record CategoryNameRequest(@NotBlank @Size(max=80) String name) {}
    public record CatalogItem(Long id, String name) {}
    private final CategoryRepository categories;
    private final IngredientRepository ingredients;
    private final RecipeRepository recipes;
    private final RecipeIngredientRepository recipeIngredients;
    public AdminCatalogController(CategoryRepository categories, IngredientRepository ingredients, RecipeRepository recipes, RecipeIngredientRepository recipeIngredients) {
        this.categories=categories; this.ingredients=ingredients; this.recipes=recipes; this.recipeIngredients=recipeIngredients;
    }
    @GetMapping("/categories") public List<CatalogItem> categories() { return categories.findAllByOrderByNameAsc().stream().map(c -> new CatalogItem(c.getId(),c.getName())).toList(); }
    @PostMapping("/categories") public CatalogItem addCategory(@Valid @RequestBody CategoryNameRequest request) { String n=request.name().trim(); if(categories.existsByNameIgnoreCase(n)) throw conflict("Категория с таким названием уже существует"); Category c=categories.save(new Category(n)); return new CatalogItem(c.getId(),c.getName()); }
    @PutMapping("/categories/{id}") @Transactional public CatalogItem renameCategory(@PathVariable Long id,@Valid @RequestBody CategoryNameRequest request) { Category c=categories.findById(id).orElseThrow(()->notFound("Категория не найдена")); String n=request.name().trim(); if(categories.findByNameIgnoreCase(n).filter(x->!x.getId().equals(id)).isPresent()) throw conflict("Категория с таким названием уже существует"); String old=c.getName(); c.rename(n); categories.save(c); recipes.findAll().stream().filter(r->r.getCategory().equalsIgnoreCase(old)).forEach(r->r.renameCategory(n)); return new CatalogItem(c.getId(),c.getName()); }
    @DeleteMapping("/categories/{id}") public void deleteCategory(@PathVariable Long id) { Category c=categories.findById(id).orElseThrow(()->notFound("Категория не найдена")); if(recipes.existsByCategoryIgnoreCase(c.getName())) throw conflict("Нельзя удалить категорию, которая используется в блюдах"); categories.delete(c); }
    @GetMapping("/ingredients") public List<CatalogItem> ingredients() { return ingredients.findAllByOrderByNameAsc().stream().map(i -> new CatalogItem(i.getId(),i.getName())).toList(); }
    @PostMapping("/ingredients") public CatalogItem addIngredient(@Valid @RequestBody NameRequest request) { String n=request.name().trim(); if(ingredients.existsByNameIgnoreCase(n)) throw conflict("Ингредиент с таким названием уже существует"); Ingredient i=ingredients.save(new Ingredient(n)); return new CatalogItem(i.getId(),i.getName()); }
    @PutMapping("/ingredients/{id}") public CatalogItem renameIngredient(@PathVariable Long id,@Valid @RequestBody NameRequest request) { Ingredient i=ingredients.findById(id).orElseThrow(()->notFound("Ингредиент не найден")); String n=request.name().trim(); if(ingredients.findByNameIgnoreCase(n).filter(x->!x.getId().equals(id)).isPresent()) throw conflict("Ингредиент с таким названием уже существует"); i.rename(n); ingredients.save(i); return new CatalogItem(i.getId(),i.getName()); }
    @DeleteMapping("/ingredients/{id}") public void deleteIngredient(@PathVariable Long id) { Ingredient i=ingredients.findById(id).orElseThrow(()->notFound("Ингредиент не найден")); if(recipeIngredients.existsByIngredientId(id)) throw conflict("Нельзя удалить ингредиент, который используется в блюдах"); ingredients.delete(i); }
    private static ResponseStatusException conflict(String m) { return new ResponseStatusException(HttpStatus.CONFLICT,m); }
    private static ResponseStatusException notFound(String m) { return new ResponseStatusException(HttpStatus.NOT_FOUND,m); }
}
