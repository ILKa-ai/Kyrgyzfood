package com.example.kyrgyzfood.recipe;
import org.springframework.data.jpa.repository.JpaRepository;
public interface RecipeIngredientRepository extends JpaRepository<RecipeIngredient,Long> {
 boolean existsByIngredientId(Long id);
}
