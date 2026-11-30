package com.example.kyrgyzfood.recipe;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "recipe_ingredient_items")
public class RecipeIngredient {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "recipe_id") private Recipe recipe;
    @ManyToOne(optional = false, fetch = FetchType.EAGER) @JoinColumn(name = "ingredient_id") private Ingredient ingredient;
    @Column(precision = 12, scale = 3) private BigDecimal quantity;
    @Column(length = 40) private String unit;
    @Column(length = 120) private String note;
    @Column(nullable = false) private int position;
    protected RecipeIngredient() {}
    public RecipeIngredient(Recipe recipe, Ingredient ingredient, BigDecimal quantity, String unit, String note, int position) {
        this.recipe=recipe; this.ingredient=ingredient; this.quantity=quantity; this.unit=unit; this.note=note; this.position=position;
    }
    public Ingredient getIngredient() { return ingredient; }
    public BigDecimal getQuantity() { return quantity; }
    public String getUnit() { return unit; }
    public String getNote() { return note; }
    public int getPosition() { return position; }
}
