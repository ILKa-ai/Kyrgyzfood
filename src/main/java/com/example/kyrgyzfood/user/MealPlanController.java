package com.example.kyrgyzfood.user;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/user/meal-plans")
@PreAuthorize("hasAnyRole('USER', 'ADMIN')")
public class MealPlanController {
    private final MealPlanService plans;
    public MealPlanController(MealPlanService plans) { this.plans = plans; }

    @GetMapping public List<MealPlanDtos.Response> list(Authentication auth) { return plans.list(auth.getName()); }
    @PostMapping public MealPlanDtos.Response create(Authentication auth, @Valid @RequestBody MealPlanDtos.SaveRequest request) { return plans.create(auth.getName(), request); }
    @GetMapping("/{id}") public MealPlanDtos.Response get(Authentication auth, @PathVariable Long id) { return plans.get(auth.getName(), id); }
    @PutMapping("/{id}") public MealPlanDtos.Response update(Authentication auth, @PathVariable Long id, @Valid @RequestBody MealPlanDtos.SaveRequest request) { return plans.update(auth.getName(), id, request); }
    @PostMapping("/{id}/duplicate") public MealPlanDtos.Response duplicate(Authentication auth, @PathVariable Long id) { return plans.duplicate(auth.getName(), id); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(Authentication auth, @PathVariable Long id) { plans.delete(auth.getName(), id); }
}
