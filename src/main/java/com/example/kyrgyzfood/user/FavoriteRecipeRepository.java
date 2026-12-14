package com.example.kyrgyzfood.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

public interface FavoriteRecipeRepository extends JpaRepository<FavoriteRecipe, Long> {
    @EntityGraph(attributePaths = {"recipe"})
    List<FavoriteRecipe> findAllByUserOrderByCreatedAtDesc(AppUser user);
    boolean existsByUserAndRecipe_Id(AppUser user, Long recipeId);
    @Transactional
    void deleteByUserAndRecipe_Id(AppUser user, Long recipeId);
}
