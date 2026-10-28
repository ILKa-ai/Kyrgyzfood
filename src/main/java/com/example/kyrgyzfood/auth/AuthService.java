package com.example.kyrgyzfood.auth;

import com.example.kyrgyzfood.user.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Service
public class AuthService {
    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AppUserRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public AppUser register(AuthDtos.RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Пароль должен занимать не более 72 байт в UTF-8");
        }
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Пользователь с таким e-mail уже зарегистрирован");
        }
        return users.save(new AppUser(request.name().trim(), email,
                passwordEncoder.encode(request.password()), Role.USER));
    }

    @Transactional(readOnly = true)
    public AppUser findByEmail(String email) {
        return users.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Сеанс пользователя не найден"));
    }

    public static String normalizeEmail(String email) { return email.trim().toLowerCase(Locale.ROOT); }
}
