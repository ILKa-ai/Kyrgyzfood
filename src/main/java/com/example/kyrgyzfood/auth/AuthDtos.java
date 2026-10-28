package com.example.kyrgyzfood.auth;

import com.example.kyrgyzfood.user.AppUser;
import com.example.kyrgyzfood.user.Role;
import jakarta.validation.constraints.*;
import java.time.Instant;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(@NotBlank @Size(min = 2, max = 100) String name,
                                  @NotBlank @Email @Size(max = 254) String email,
                                  @NotBlank @Size(min = 8, max = 72) String password) {}
    public record LoginRequest(@NotBlank @Email @Size(max = 254) String email,
                               @NotBlank String password) {}
    public record UserResponse(Long id, String name, String email, Role role, Instant createdAt) {
        public static UserResponse from(AppUser user) {
            return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole(), user.getCreatedAt());
        }
    }
    public record MessageResponse(String message) {}
}
