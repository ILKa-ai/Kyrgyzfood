package com.example.kyrgyzfood.user;

import com.example.kyrgyzfood.auth.AuthDtos;
import com.example.kyrgyzfood.auth.AuthService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {
    public record UpdateRequest(@NotBlank @Size(min = 2, max = 100) String name,
                                @NotBlank @Email @Size(max = 254) String email,
                                @NotNull Role role) {}

    private final AppUserRepository users;

    public AdminUserController(AppUserRepository users) {
        this.users = users;
    }

    @GetMapping
    public List<AuthDtos.UserResponse> list(@RequestParam(required = false) String q) {
        String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return users.findAll().stream()
                .filter(user -> query.isEmpty()
                        || user.getName().toLowerCase(Locale.ROOT).contains(query)
                        || user.getEmail().toLowerCase(Locale.ROOT).contains(query))
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(AuthDtos.UserResponse::from)
                .toList();
    }

    @PutMapping("/{id}")
    @Transactional
    public AuthDtos.UserResponse update(@PathVariable Long id, @Valid @RequestBody UpdateRequest request,
                                        Authentication authentication) {
        AppUser user = users.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Пользователь не найден"));
        if (AuthService.normalizeEmail(authentication.getName()).equals(user.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Нельзя редактировать аккаунт администратора, под которым выполнен вход");
        }
        String email = AuthService.normalizeEmail(request.email());
        users.findByEmail(email).filter(existing -> !existing.getId().equals(id)).ifPresent(existing -> {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Пользователь с таким e-mail уже существует");
        });
        if (user.getRole() == Role.ADMIN && request.role() != Role.ADMIN && users.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Нельзя снять роль с последнего администратора");
        }
        user.updateAccount(request.name().trim(), email, request.role());
        return AuthDtos.UserResponse.from(users.save(user));
    }
}
