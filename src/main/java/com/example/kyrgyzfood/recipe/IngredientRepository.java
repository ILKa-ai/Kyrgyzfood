package com.example.kyrgyzfood.recipe;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface IngredientRepository extends JpaRepository<Ingredient,Long> {
 List<Ingredient> findAllByOrderByNameAsc(); Optional<Ingredient> findByNameIgnoreCase(String name);
 boolean existsByNameIgnoreCase(String name);
}
