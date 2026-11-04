package com.example.kyrgyzfood.user;

import com.example.kyrgyzfood.auth.AuthDtos;
import com.example.kyrgyzfood.auth.AuthService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/user")
@PreAuthorize("hasAnyRole('USER', 'ADMIN')")
public class UserController {
    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/profile")
    public AuthDtos.UserResponse profile(Authentication authentication) {
        return AuthDtos.UserResponse.from(authService.findByEmail(authentication.getName()));
    }
}
