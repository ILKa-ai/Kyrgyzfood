package com.example.kyrgyzfood.user;

import com.example.kyrgyzfood.auth.AuthService;
import com.example.kyrgyzfood.recipe.RecipeResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@RestController @RequestMapping("/api/user/favorites") @PreAuthorize("hasAnyRole('USER','ADMIN')")
public class FavoriteRecipeController {
    private final FavoriteRecipeRepository favorites; private final com.example.kyrgyzfood.recipe.RecipeRepository recipes; private final AuthService auth;
    public FavoriteRecipeController(FavoriteRecipeRepository favorites, com.example.kyrgyzfood.recipe.RecipeRepository recipes, AuthService auth){this.favorites=favorites;this.recipes=recipes;this.auth=auth;}
    @GetMapping @Transactional(readOnly = true) public List<RecipeResponse> list(Authentication authentication){var user=auth.findByEmail(authentication.getName());return favorites.findAllByUserOrderByCreatedAtDesc(user).stream().map(f->RecipeResponse.from(f.getRecipe())).toList();}
    @PostMapping("/{recipeId}") @ResponseStatus(HttpStatus.NO_CONTENT) public void add(Authentication authentication,@PathVariable Long recipeId){var user=auth.findByEmail(authentication.getName());if(favorites.existsByUserAndRecipe_Id(user,recipeId))return;var recipe=recipes.findWithDetailsById(recipeId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Рецепт не найден"));favorites.save(new FavoriteRecipe(user,recipe));}
    @DeleteMapping("/{recipeId}") @ResponseStatus(HttpStatus.NO_CONTENT) public void remove(Authentication authentication,@PathVariable Long recipeId){favorites.deleteByUserAndRecipe_Id(auth.findByEmail(authentication.getName()),recipeId);}
}
