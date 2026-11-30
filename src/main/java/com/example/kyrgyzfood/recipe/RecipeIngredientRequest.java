package com.example.kyrgyzfood.recipe;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
public record RecipeIngredientRequest(@NotNull @Positive Long ingredientId,
                                      @Positive @Digits(integer=9, fraction=3) BigDecimal quantity,
                                      @Size(max=40) String unit, @Size(max=120) String note) {
    @AssertTrue(message = "Для ингредиента укажите положительное количество или примечание")
    public boolean isMeasureValid() {
        boolean hasNote = note != null && !note.isBlank();
        boolean hasUnit = unit != null && !unit.isBlank();
        return quantity != null ? !hasNote : hasNote && !hasUnit;
    }
}
