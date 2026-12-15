package com.example.kyrgyzfood;

import com.example.kyrgyzfood.recipe.RecipeService;
import com.example.kyrgyzfood.recipe.AdminCatalogController;
import com.example.kyrgyzfood.user.*;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:catalog_test")
@ActiveProfiles("local")
class KyrgyzFoodApplicationTests {

    @Test
    @Transactional
    void recommendationsUseEditedPrice(@Autowired UserController controller, @Autowired AppUserRepository users,
                                        @Autowired RecipeService recipes, @Autowired AdminCatalogController admin) {
        String email = "price-test@example.org";
        users.save(new AppUser("Test", email, "test", Role.ADMIN));
        var auth = new UsernamePasswordAuthenticationToken(email, null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        SecurityContextHolder.getContext().setAuthentication(auth);
        try {
            var milk = admin.ingredients().stream().filter(i -> i.name().equals("Кымыз")).findFirst().orElseThrow();
            admin.editIngredient(milk.id(), new AdminCatalogController.IngredientRequest("Кымыз", BigDecimal.ZERO, "л"));
            var drink = recipes.list().stream().filter(r -> r.name().equals("Кымыз")).findFirst().orElseThrow();
            assertEquals(0, drink.costPerServing().signum());
            assertTrue(controller.recommendations(auth, 0, "ANY", BigDecimal.ZERO).contains(drink));
            admin.editIngredient(milk.id(), new AdminCatalogController.IngredientRequest("Кымыз", BigDecimal.valueOf(200), "л"));
            assertTrue(controller.recommendations(auth, 0, "ANY", BigDecimal.ZERO).isEmpty());
            var updated = recipes.get(drink.id());
            assertEquals(new BigDecimal("50.00"), updated.costPerServing());
            assertTrue(controller.recommendations(auth, 0, "ANY", updated.costPerServing()).stream()
                    .allMatch(r -> r.costPerServing().compareTo(updated.costPerServing()) <= 0));
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @Test
    void seededRecipesHavePrices(@Autowired RecipeService recipes) {
        var catalog = recipes.list();
        assertFalse(catalog.isEmpty());
        for (var recipe : catalog) {
            for (var item : recipe.ingredientItems()) {
                assertNotNull(item.cost(), recipe.name() + " / " + item.name() + " / " + item.unit());
            }
            assertNotNull(recipe.costPerServing(), recipe.name());
        }
    }

}
