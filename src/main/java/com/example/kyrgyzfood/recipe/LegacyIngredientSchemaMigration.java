package com.example.kyrgyzfood.recipe;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.stereotype.Component;

import java.sql.DatabaseMetaData;
import java.sql.ResultSet;

/** Makes older databases compatible with the current ingredient model, which no longer uses unit_id. */
@Component
@Order(5)
public class LegacyIngredientSchemaMigration implements ApplicationRunner {
    private final JdbcTemplate jdbc;

    public LegacyIngredientSchemaMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        jdbc.execute((ConnectionCallback<Void>) connection -> {
            DatabaseMetaData metadata = connection.getMetaData();
            String schema = connection.getSchema();
            boolean legacyUnitIdIsRequired = false;
            try (ResultSet columns = metadata.getColumns(connection.getCatalog(), schema, null, null)) {
                while (columns.next()) {
                    if ("ingredients".equalsIgnoreCase(columns.getString("TABLE_NAME"))
                            && "unit_id".equalsIgnoreCase(columns.getString("COLUMN_NAME"))
                            && columns.getInt("NULLABLE") == DatabaseMetaData.columnNoNulls) {
                        legacyUnitIdIsRequired = true;
                        break;
                    }
                }
            }
            if (legacyUnitIdIsRequired) {
                try (var statement = connection.createStatement()) {
                    statement.execute("ALTER TABLE ingredients ALTER COLUMN unit_id DROP NOT NULL");
                }
            }
            return null;
        });
    }
}
