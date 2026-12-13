package com.smartbill.service;

import com.smartbill.dto.CreateUserRequest;
import com.smartbill.dto.LoginRequest;
import com.smartbill.dto.LoginResponse;
import com.smartbill.dto.RegisterRequest;
import com.smartbill.dto.UserDto;
import com.smartbill.exception.BadRequestException;
import com.smartbill.exception.ResourceNotFoundException;
import com.smartbill.model.Role;
import com.smartbill.model.User;
import com.smartbill.repository.UserRepository;
import com.smartbill.security.JwtTokenProvider;
import com.smartbill.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtTokenProvider tokenProvider;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       JwtTokenProvider tokenProvider,
                       PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.tokenProvider = tokenProvider;
        this.passwordEncoder = passwordEncoder;
    }

    public LoginResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail().trim().toLowerCase(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return new LoginResponse(jwt, principal.getId(), principal.getName(), principal.getEmail(), principal.getRole());
    }

    /**
     * Public self-registration creates a CASHIER account and signs the user in immediately.
     * Privilege elevation to ADMIN is never permitted via public registration.
     */
    public LoginResponse register(RegisterRequest request) {
        String cleanEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new BadRequestException("An account with email " + cleanEmail + " already exists");
        }

        User user = new User(
                request.getName().trim(),
                cleanEmail,
                passwordEncoder.encode(request.getPassword()),
                Role.CASHIER
        );
        userRepository.save(user);

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(cleanEmail, request.getPassword())
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return new LoginResponse(jwt, principal.getId(), principal.getName(), principal.getEmail(), principal.getRole());
    }

    public UserDto getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        return new UserDto(user);
    }

    public List<UserDto> getAllUsers() {
        return userRepository.findAll().stream()
                .map(UserDto::new)
                .collect(Collectors.toList());
    }

    public UserDto createCashier(String name, String email, String password) {
        if (name == null || name.isBlank() || email == null || email.isBlank() || password == null || password.length() < 6) {
            throw new BadRequestException("Valid name, email, and password (min 6 characters) are required");
        }
        String cleanEmail = email.trim().toLowerCase();
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new BadRequestException("An account with email " + cleanEmail + " already exists");
        }

        User cashier = new User(name.trim(), cleanEmail, passwordEncoder.encode(password), Role.CASHIER);
        User saved = userRepository.save(cashier);
        return new UserDto(saved);
    }

    public UserDto createUser(CreateUserRequest request) {
        String cleanEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new BadRequestException("An account with email " + cleanEmail + " already exists");
        }

        User user = new User(
                request.getName().trim(),
                cleanEmail,
                passwordEncoder.encode(request.getPassword()),
                request.getRole() != null ? request.getRole() : Role.CASHIER
        );
        return new UserDto(userRepository.save(user));
    }

    public UserDto toggleUserStatus(String id, String currentAdminEmail) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (target.getEmail().equalsIgnoreCase(currentAdminEmail)) {
            throw new BadRequestException("You cannot deactivate your own active administrator account");
        }

        target.setActive(!target.isActive());
        return new UserDto(userRepository.save(target));
    }

    public void changePassword(String email, String currentPassword, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BadRequestException("Current password does not match");
        }

        if (newPassword == null || newPassword.trim().length() < 6) {
            throw new BadRequestException("New password must be at least 6 characters long");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}
