package com.example.kyrgyzfood.recipe;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;
import java.util.regex.*;

@Component
@Order(10)
public class RecipeCatalogMigration implements ApplicationRunner {
    private static final Pattern AMOUNT = Pattern.compile("^(.+?)\\s*[—–-]\\s*(\\d+(?:[.,]\\d+)?|½|¼|¾|⅓|⅔)\\s*(.*)$", Pattern.UNICODE_CHARACTER_CLASS);
    private final RecipeRepository recipes; private final IngredientRepository ingredients; private final CategoryRepository categories;
    public RecipeCatalogMigration(RecipeRepository recipes, IngredientRepository ingredients, CategoryRepository categories) { this.recipes=recipes;this.ingredients=ingredients;this.categories=categories; }
    @Override @Transactional public void run(ApplicationArguments args) {
        for (Recipe recipe : recipes.findAllByOrderByIdAsc()) {
            String category=recipe.getCategory().trim(); categories.findByNameIgnoreCase(category).orElseGet(()->categories.save(new Category(category)));
            if (!recipe.getIngredientItems().isEmpty()) continue;
            List<RecipeIngredient> rows=new ArrayList<>(); int position=0;
            for (String raw : recipe.getIngredients().split("\\R|;")) {
                String line=raw.trim(); if(line.isEmpty()) continue;
                Matcher m=AMOUNT.matcher(line); String name=line, unit=null, note=null; BigDecimal quantity=null;
                if(m.matches()) { name=m.group(1).trim(); String n=m.group(2); quantity=switch(n){case "½"->new BigDecimal("0.5");case "¼"->new BigDecimal("0.25");case "¾"->new BigDecimal("0.75");case "⅓"->new BigDecimal("0.333");case "⅔"->new BigDecimal("0.667");default->new BigDecimal(n.replace(',','.'));}; unit=m.group(3).trim();if(unit.isEmpty())unit=null; }
                else { int dash=line.indexOf('—'); if(dash>0){name=line.substring(0,dash).trim();note=line.substring(dash+1).trim();} }
                final String ingredientName=name;
                Ingredient ingredient=ingredients.findByNameIgnoreCase(ingredientName).orElseGet(()->ingredients.save(new Ingredient(ingredientName)));
                rows.add(new RecipeIngredient(recipe,ingredient,quantity,unit,note,position++));
            }
            if(!rows.isEmpty()) recipe.setIngredientItems(rows);
        }
        ingredients.findAll().forEach(IngredientPricing::initialize);
        recipes.flush();
    }
}
