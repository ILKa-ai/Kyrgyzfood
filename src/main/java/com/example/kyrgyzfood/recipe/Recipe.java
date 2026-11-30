package com.example.kyrgyzfood.recipe;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.util.Arrays;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "recipes")
public class Recipe {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 150) private String name;
    @Column(nullable = false, length = 80) private String category;
    @Column(nullable = false, length = 500) private String imageUrl;
    @Column(nullable = false, length = 1000) private String description;
    @Column(nullable = false) private Integer calories;
    @Column(nullable = false) private Integer cookingTime;
    @Column(nullable = false) private Integer servings;
    @Column(nullable = false, columnDefinition = "TEXT") private String ingredients;
    @Column(nullable = false, columnDefinition = "TEXT") private String steps;

    // Нормализованные дочерние таблицы позволяют работать с каждым продуктом и шагом отдельно.
    @ElementCollection
    @CollectionTable(name = "recipe_ingredients", joinColumns = @JoinColumn(name = "recipe_id"))
    @Column(name = "ingredient_line", nullable = false, length = 300)
    @OrderColumn(name = "position")
    private List<String> ingredientRows;

    @ElementCollection
    @CollectionTable(name = "recipe_steps", joinColumns = @JoinColumn(name = "recipe_id"))
    @Column(name = "step_text", nullable = false, length = 1000)
    @OrderColumn(name = "position")
    private List<String> stepRows;

    @OneToMany(mappedBy = "recipe", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<RecipeIngredient> ingredientItems = new ArrayList<>();

    protected Recipe() {}
    public Recipe(String name, String category, String imageUrl, String description, int calories, int cookingTime,
                  int servings, String ingredients, String steps) {
        this.name=name; this.category=category; this.imageUrl=imageUrl; this.description=description;
        this.calories=calories; this.cookingTime=cookingTime; this.servings=servings;
        this.ingredients=ingredients; this.steps=steps;
        this.ingredientRows=lines(ingredients);
        this.stepRows=lines(steps);
    }
    private static List<String> lines(String text) {
        return new ArrayList<>(Arrays.stream(text.split("\\R")).map(String::trim).filter(line -> !line.isEmpty()).toList());
    }
    void migrateLegacyDetails() {
        if ((ingredientRows == null || ingredientRows.isEmpty()) && ingredients != null) ingredientRows = lines(ingredients);
        if ((stepRows == null || stepRows.isEmpty()) && steps != null) stepRows = lines(steps);
    }
    void updateImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
    void renameCategory(String category) { this.category = category; }
    void updateDetails(String name, String category, String imageUrl, String description, int calories,
                       int cookingTime, int servings, String ingredients, String steps) {
        this.name = name;
        this.category = category;
        this.imageUrl = imageUrl;
        this.description = description;
        this.calories = calories;
        this.cookingTime = cookingTime;
        this.servings = servings;
        this.ingredients = ingredients;
        this.steps = steps;
        this.ingredientRows = lines(ingredients);
        this.stepRows = lines(steps);
    }
    public Long getId(){return id;} public String getName(){return name;} public String getCategory(){return category;}
    public String getImageUrl(){return imageUrl;} public String getDescription(){return description;}
    public Integer getCalories(){return calories;} public Integer getCookingTime(){return cookingTime;}
    public Integer getServings(){return servings;}
    public String getIngredients(){return ingredientRows == null || ingredientRows.isEmpty() ? ingredients : String.join("\n", ingredientRows);}
    public String getSteps(){return stepRows == null || stepRows.isEmpty() ? steps : String.join("\n", stepRows);}
    @JsonIgnore public List<String> getIngredientRows(){return ingredientRows;}
    @JsonIgnore public List<String> getStepRows(){return stepRows;}
    public List<RecipeIngredient> getIngredientItems(){ return ingredientItems == null ? List.of() : ingredientItems; }
    void setIngredientItems(List<RecipeIngredient> items) { ingredientItems.clear(); ingredientItems.addAll(items); }
}
