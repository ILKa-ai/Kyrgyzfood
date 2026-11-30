package com.example.kyrgyzfood.recipe;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {
    @EntityGraph(attributePaths = {"ingredientRows", "stepRows"})
    List<Recipe> findAllByOrderByIdAsc();

    @EntityGraph(attributePaths = {"ingredientRows", "stepRows"})
    @Query("select r from Recipe r where r.id = :id")
    Optional<Recipe> findWithDetailsById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"ingredientRows", "stepRows"})
    Optional<Recipe> findByName(String name);
    boolean existsByCategoryIgnoreCase(String category);
}
