package com.example.kyrgyzfood.recipe;

import jakarta.persistence.*;

@Entity
@Table(name = "ingredients", uniqueConstraints = @UniqueConstraint(columnNames = "name"))
public class Ingredient {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 150) private String name;
    @Column(precision = 12, scale = 2)
    private java.math.BigDecimal price;
    @Column(length = 40)
    private String priceUnit;

    public java.math.BigDecimal getPrice() { return price; }
    public String getPriceUnit() { return priceUnit; }
    public void setPrice(java.math.BigDecimal price, String unit) {
        this.price = price;
        this.priceUnit = unit;
    }

    protected Ingredient() {}
    public Ingredient(String name) { this.name = name; }
    public Long getId() { return id; }
    public String getName() { return name; }
    public void rename(String name) { this.name = name; }
}
