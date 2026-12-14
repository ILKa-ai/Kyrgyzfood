package com.example.kyrgyzfood.user;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "app_users", uniqueConstraints = @UniqueConstraint(name = "uk_app_users_email", columnNames = "email"))
public class AppUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Enumerated(EnumType.STRING) @Column(length = 10) private Gender gender;
    private Integer age;
    private Integer heightCm;
    private Double weightKg;
    private String activityLevel;
    private String nutritionGoal;
    @Column(length = 1000) private String preferredCategories;
    @Column(length = 1000) private String excludedIngredients;
    private Integer maxCookingTime;
    @Column(columnDefinition = "TEXT") private String lastCalculation;

    protected AppUser() {}

    public AppUser(String name, String email, String passwordHash, Role role) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.createdAt = Instant.now();
    }

    @PrePersist
    private void setCreatedAtIfMissing() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public Instant getCreatedAt() { return createdAt; }
    public Gender getGender() { return gender; }
    public Integer getAge() { return age; }
    public Integer getHeightCm() { return heightCm; }
    public Double getWeightKg() { return weightKg; }
    public String getActivityLevel() { return activityLevel; }
    public String getNutritionGoal() { return nutritionGoal; }
    public String getPreferredCategories() { return preferredCategories; }
    public String getExcludedIngredients() { return excludedIngredients; }
    public Integer getMaxCookingTime() { return maxCookingTime; }
    public String getLastCalculation() { return lastCalculation; }
    public void updateAccount(String name, String email, Role role) {
        this.name = name;
        this.email = email;
        this.role = role;
    }
    public void updateNutrition(Gender gender, Integer age, Integer heightCm, Double weightKg, String activityLevel,
                                String nutritionGoal, String preferredCategories, String excludedIngredients, Integer maxCookingTime) {
        this.gender=gender; this.age=age; this.heightCm=heightCm; this.weightKg=weightKg; this.activityLevel=activityLevel;
        this.nutritionGoal=nutritionGoal; this.preferredCategories=preferredCategories; this.excludedIngredients=excludedIngredients;
        this.maxCookingTime=maxCookingTime;
    }
    public void setLastCalculation(String result) { this.lastCalculation=result; }
}
