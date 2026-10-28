package com.example.kyrgyzfood.security;

import com.example.kyrgyzfood.user.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminBootstrap {
    @Bean
    ApplicationRunner createInitialAdmin(AppUserRepository users, PasswordEncoder encoder,
            @Value("${app.bootstrap-admin.email:}") String email,
            @Value("${app.bootstrap-admin.password:}") String password,
            @Value("${app.bootstrap-admin.name:Администратор}") String name) {
        return args -> {
            if (email.isBlank() && password.isBlank()) return;
            if (email.isBlank() || password.isBlank())
                throw new IllegalStateException("Для начального администратора задайте и email, и пароль");
            if (password.length() < 8)
                throw new IllegalStateException("Пароль начального администратора должен содержать не менее 8 символов");
            String normalized = email.trim().toLowerCase(java.util.Locale.ROOT);
            if (!users.existsByEmail(normalized)) {
                users.save(new AppUser(name.trim(), normalized, encoder.encode(password), Role.ADMIN));
            }
        };
    }
}
