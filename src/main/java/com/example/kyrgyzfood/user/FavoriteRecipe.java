package com.example.kyrgyzfood.user;

import com.example.kyrgyzfood.recipe.Recipe;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "favorite_recipes", uniqueConstraints = @UniqueConstraint(name = "uk_favorite_user_recipe", columnNames = {"user_id", "recipe_id"}))
public class FavoriteRecipe {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "user_id", nullable = false) private AppUser user;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "recipe_id", nullable = false) private Recipe recipe;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    protected FavoriteRecipe() {}
    public FavoriteRecipe(AppUser user, Recipe recipe) { this.user=user; this.recipe=recipe; this.createdAt=Instant.now(); }
    public Long getId(){return id;} public Recipe getRecipe(){return recipe;} public Instant getCreatedAt(){return createdAt;}
}
