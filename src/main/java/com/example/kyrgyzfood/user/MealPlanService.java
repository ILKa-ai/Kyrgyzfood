package com.example.kyrgyzfood.user;

import com.example.kyrgyzfood.auth.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

@Service
public class MealPlanService {
    private final MealPlanRepository plans;
    private final AuthService auth;
    private final AppUserRepository users;
    private final ObjectMapper mapper;

    public MealPlanService(MealPlanRepository plans, AuthService auth, AppUserRepository users, ObjectMapper mapper) {
        this.plans = plans;
        this.auth = auth;
        this.users = users;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<MealPlanDtos.Response> list(String email) {
        AppUser user = auth.findByEmail(email);
        return plans.findAllByUser_IdOrderByUpdatedAtDesc(user.getId()).stream().map(this::response).toList();
    }

    @Transactional
    public MealPlanDtos.Response create(String email, MealPlanDtos.SaveRequest request) {
        AppUser user = auth.findByEmail(email);
        validatePlan(request);
        return response(plans.save(new MealPlan(user, request.title().trim(), request.dailyCalories(),
                request.daysCount(), json(request.plan()))));
    }

    @Transactional(readOnly = true)
    public MealPlanDtos.Response get(String email, Long id) {
        return response(owned(email, id));
    }

    @Transactional
    public MealPlanDtos.Response update(String email, Long id, MealPlanDtos.SaveRequest request) {
        MealPlan plan = owned(email, id);
        validatePlan(request);
        plan.update(request.title().trim(), request.dailyCalories(), request.daysCount(), json(request.plan()));
        return response(plans.save(plan));
    }

    @Transactional
    public MealPlanDtos.Response duplicate(String email, Long id) {
        MealPlan original = owned(email, id);
        AppUser user = auth.findByEmail(email);
        String suffix = " — копия";
        String title = original.getTitle();
        if (title.length() + suffix.length() > 120) title = title.substring(0, 120 - suffix.length());
        return response(plans.save(new MealPlan(user, title + suffix, original.getDailyCalories(),
                original.getDaysCount(), original.getPlanJson())));
    }

    @Transactional
    public void delete(String email, Long id) {
        plans.delete(owned(email, id));
    }

    private MealPlan owned(String email, Long id) {
        AppUser user = auth.findByEmail(email);
        return plans.findByIdAndUser_Id(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Рацион не найден"));
    }

    private void validatePlan(MealPlanDtos.SaveRequest request) {
        JsonNode days = request.plan().path("days");
        if (!days.isArray() || days.size() != request.daysCount())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Количество дней не совпадает с содержимым рациона");
        if (request.plan().path("dailyCalories").asInt(-1) != request.dailyCalories())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Целевая калорийность не совпадает с данными рациона");
        if (!request.plan().path("days").isEmpty() && request.plan().path("days").isArray()) {
            for (JsonNode day : days) {
                if (!day.path("meals").isArray() || day.path("meals").isEmpty())
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "В каждом дне рациона должны быть приёмы пищи");
            }
        }
    }

    private String json(JsonNode plan) {
        try { return mapper.writeValueAsString(plan); }
        catch (Exception exception) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Не удалось сохранить содержимое рациона"); }
    }

    private MealPlanDtos.Response response(MealPlan plan) {
        try {
            return new MealPlanDtos.Response(plan.getId(), plan.getTitle(), plan.getDailyCalories(), plan.getDaysCount(),
                    plan.getCreatedAt(), plan.getUpdatedAt(), mapper.readTree(plan.getPlanJson()));
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Не удалось прочитать сохранённый рацион");
        }
    }
}
