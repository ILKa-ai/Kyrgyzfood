package com.example.kyrgyzfood.recipe;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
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
    public record IngredientRequest(@NotBlank @Size(max=150) String name,
                                    @NotNull @PositiveOrZero @Digits(integer=10, fraction=2) BigDecimal price,
                                    @NotBlank @Size(max=40) String priceUnit) {}
    public record IngredientItem(Long id, String name, BigDecimal price, String priceUnit) {
        static IngredientItem from(Ingredient item) {
            return new IngredientItem(item.getId(), item.getName(), item.getPrice(), item.getPriceUnit());
        }
    }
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
    @GetMapping("/ingredients")
    public List<IngredientItem> ingredients() {
        return ingredients.findAllByOrderByNameAsc().stream().map(IngredientItem::from).toList();
    }

    @PostMapping("/ingredients")
    public IngredientItem addIngredient(@Valid @RequestBody IngredientRequest request) {
        String name = request.name().trim();
        if (ingredients.existsByNameIgnoreCase(name)) throw conflict("Ингредиент с таким названием уже существует");
        Ingredient item = new Ingredient(name);
        item.setPrice(request.price(), request.priceUnit().trim());
        return IngredientItem.from(ingredients.save(item));
    }

    @PutMapping("/ingredients/{id}")
    @Transactional
    public IngredientItem editIngredient(@PathVariable Long id, @Valid @RequestBody IngredientRequest request) {
        Ingredient item = ingredients.findById(id).orElseThrow(() -> notFound("Ингредиент не найден"));
        String name = request.name().trim();
        if (ingredients.findByNameIgnoreCase(name).filter(x -> !x.getId().equals(id)).isPresent()) {
            throw conflict("Ингредиент с таким названием уже существует");
        }
        item.rename(name);
        item.setPrice(request.price(), request.priceUnit().trim());
        return IngredientItem.from(item);
    }
    @DeleteMapping("/ingredients/{id}") public void deleteIngredient(@PathVariable Long id) { Ingredient i=ingredients.findById(id).orElseThrow(()->notFound("Ингредиент не найден")); if(recipeIngredients.existsByIngredientId(id)) throw conflict("Нельзя удалить ингредиент, который используется в блюдах"); ingredients.delete(i); }
    private static ResponseStatusException conflict(String m) { return new ResponseStatusException(HttpStatus.CONFLICT,m); }
    private static ResponseStatusException notFound(String m) { return new ResponseStatusException(HttpStatus.NOT_FOUND,m); }
}
