package com.example.kyrgyzfood.user;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MealPlanRepository extends JpaRepository<MealPlan, Long> {
    List<MealPlan> findAllByUser_IdOrderByUpdatedAtDesc(Long userId);
    Optional<MealPlan> findByIdAndUser_Id(Long id, Long userId);
}
