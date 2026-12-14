package com.example.kyrgyzfood.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "saved_meal_plans")
public class MealPlan {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(name = "daily_calories", nullable = false)
    private int dailyCalories;

    @Column(name = "days_count", nullable = false)
    private int daysCount;

    @Column(name = "plan_json", nullable = false, columnDefinition = "TEXT")
    private String planJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected MealPlan() {}

    public MealPlan(AppUser user, String title, int dailyCalories, int daysCount, String planJson) {
        this.user = user;
        update(title, dailyCalories, daysCount, planJson);
    }

    @PrePersist
    private void setTimestamps() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    private void updateTimestamp() { updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public AppUser getUser() { return user; }
    public String getTitle() { return title; }
    public int getDailyCalories() { return dailyCalories; }
    public int getDaysCount() { return daysCount; }
    public String getPlanJson() { return planJson; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(String title, int dailyCalories, int daysCount, String planJson) {
        this.title = title;
        this.dailyCalories = dailyCalories;
        this.daysCount = daysCount;
        this.planJson = planJson;
    }
}
