package com.example.kyrgyzfood.recipe;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {
    private final RecipeService recipes;
    public RecipeController(RecipeService recipes) { this.recipes = recipes; }
    @GetMapping public List<RecipeResponse> list() { return recipes.list(); }
    @GetMapping("/{id}") public RecipeResponse get(@PathVariable Long id) { return recipes.get(id); }
}
