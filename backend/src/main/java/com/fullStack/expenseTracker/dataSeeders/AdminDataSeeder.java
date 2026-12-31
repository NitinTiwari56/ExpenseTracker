package com.fullStack.expenseTracker.dataSeeders;

import com.fullStack.expenseTracker.enums.ERole;
import com.fullStack.expenseTracker.models.Role;
import com.fullStack.expenseTracker.models.User;
import com.fullStack.expenseTracker.repository.RoleRepository;
import com.fullStack.expenseTracker.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.ContextRefreshedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

@Component
@Slf4j
public class AdminDataSeeder {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:admin}")
    private String adminUsername;

    @Value("${app.admin.email:admin@mywallet.com}")
    private String adminEmail;

    @Value("${app.admin.password:Admin@1234}")
    private String adminPassword;

    @EventListener
    @Order(2)
    @Transactional
    public void seedAdminUser(ContextRefreshedEvent event) {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            return;
        }

        Role adminRole = roleRepository.findByName(ERole.ROLE_ADMIN)
                .orElseGet(() -> roleRepository.save(new Role(ERole.ROLE_ADMIN)));

        Optional<User> existingByEmail = userRepository.findByEmail(adminEmail.trim());

        if (existingByEmail.isPresent()) {
            User existing = existingByEmail.get();
            boolean hasAdminRole = existing.getRoles() != null && existing.getRoles().stream()
                    .anyMatch(r -> r.getName() == ERole.ROLE_ADMIN);

            if (!hasAdminRole || !existing.isEnabled()) {
                Set<Role> roles = new HashSet<>();
                roles.add(adminRole);
                existing.setRoles(roles);
                existing.setEnabled(true);
                existing.setVerificationCode(null);
                existing.setVerificationCodeExpiryTime(null);
                userRepository.save(existing);
                log.info("Ensured existing seeded admin account is enabled with ROLE_ADMIN: {}", adminEmail);
            }
            return;
        }

        String resolvedUsername = adminUsername != null && !adminUsername.isBlank()
                ? adminUsername.trim()
                : "admin";
        if (Boolean.TRUE.equals(userRepository.existsByUsername(resolvedUsername))) {
            resolvedUsername = resolvedUsername + "_admin";
        }

        Set<Role> roles = new HashSet<>();
        roles.add(adminRole);

        User adminUser = User.builder()
                .username(resolvedUsername)
                .email(adminEmail.trim())
                .password(passwordEncoder.encode(adminPassword))
                .verificationCode(null)
                .verificationCodeExpiryTime(null)
                .enabled(true)
                .createdAt(new java.util.Date())
                .roles(roles)
                .build();

        userRepository.save(adminUser);
        log.info("Seeded default admin account -> email: {}, username: {}", adminEmail.trim(), resolvedUsername);
    }
}
