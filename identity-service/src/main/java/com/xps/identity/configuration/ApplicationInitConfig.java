package com.xps.identity.configuration;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.xps.identity.constant.PredefinedPermission;
import com.xps.identity.constant.PredefinedRole;
import com.xps.identity.entity.Permission;
import com.xps.identity.entity.Role;
import com.xps.identity.entity.User;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.repository.PermissionRepository;
import com.xps.identity.repository.RoleRepository;
import com.xps.identity.repository.UserRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;

@Configuration
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ApplicationInitConfig {

    PasswordEncoder passwordEncoder;

    @NonFinal
    static final String ADMIN_USER_NAME = "admin";

    @NonFinal
    static final String ADMIN_PASSWORD = "admin";

    @Bean
    ApplicationRunner applicationRunner(
            UserRepository userRepository, RoleRepository roleRepository, PermissionRepository permissionRepository) {
        log.info("Initializing application.....");
        return args -> {
            Map<String, String> permissionDescriptions = permissionDescriptions();
            permissionDescriptions.forEach((name, description) -> permissionRepository
                    .findById(name)
                    .orElseGet(() -> permissionRepository.save(Permission.builder()
                            .name(name)
                            .description(description)
                            .build())));

            Map<String, Set<String>> rolePermissions = rolePermissions(permissionDescriptions.keySet());
            rolePermissions.forEach((roleName, permissions) -> {
                Role role = roleRepository.findById(roleName).orElseGet(() -> Role.builder()
                        .name(roleName)
                        .description(roleDescription(roleName))
                        .build());
                role.setDescription(roleDescription(roleName));
                role.setPermissions(new LinkedHashSet<>(permissionRepository.findAllById(permissions)));
                roleRepository.save(role);
            });

            if (userRepository.findByUsername(ADMIN_USER_NAME).isEmpty()) {
                Role adminRole =
                        roleRepository.findById(PredefinedRole.ADMIN_ROLE).orElseThrow();

                var roles = new LinkedHashSet<Role>();
                roles.add(adminRole);

                User user = User.builder()
                        .username(ADMIN_USER_NAME)
                        .emailVerified(true)
                        .status(UserStatus.ACTIVE)
                        .password(passwordEncoder.encode(ADMIN_PASSWORD))
                        .roles(roles)
                        .build();

                userRepository.save(user);
                log.warn("admin user has been created with default password: admin, please change it");
            }

            createDefaultAdminUser(userRepository, roleRepository, PredefinedRole.SUPER_ADMIN_ROLE, "super_admin");
            createDefaultAdminUser(userRepository, roleRepository, PredefinedRole.PRODUCT_ADMIN_ROLE, "product_admin");
            createDefaultAdminUser(userRepository, roleRepository, PredefinedRole.ORDER_ADMIN_ROLE, "order_admin");
            createDefaultAdminUser(userRepository, roleRepository, PredefinedRole.USER_ADMIN_ROLE, "user_admin");
            createDefaultAdminUser(userRepository, roleRepository, PredefinedRole.SHOP_ADMIN_ROLE, "shop_admin");
            createDefaultAdminUser(userRepository, roleRepository, PredefinedRole.SUPPORT_ADMIN_ROLE, "support_admin");
            createDefaultAdminUser(
                    userRepository, roleRepository, PredefinedRole.MARKETING_ADMIN_ROLE, "marketing_admin");

            log.info("Application initialization completed .....");
        };
    }

    private Map<String, String> permissionDescriptions() {
        Map<String, String> permissions = new LinkedHashMap<>();
        permissions.put(PredefinedPermission.ADMIN_ACCESS, "Access admin portal");
        permissions.put(PredefinedPermission.DASHBOARD_VIEW, "View admin dashboard");
        permissions.put(PredefinedPermission.PRODUCT_VIEW, "View product admin module");
        permissions.put(PredefinedPermission.PRODUCT_CREATE, "Create products or categories");
        permissions.put(PredefinedPermission.PRODUCT_UPDATE, "Update products or categories");
        permissions.put(PredefinedPermission.PRODUCT_DELETE, "Delete products or categories");
        permissions.put(PredefinedPermission.PRODUCT_APPROVE, "Approve products");
        permissions.put(PredefinedPermission.PRODUCT_REJECT, "Reject products");
        permissions.put(PredefinedPermission.ORDER_VIEW, "View orders");
        permissions.put(PredefinedPermission.ORDER_UPDATE_STATUS, "Update order status");
        permissions.put(PredefinedPermission.ORDER_CANCEL, "Cancel orders");
        permissions.put(PredefinedPermission.ORDER_REFUND, "Refund orders");
        permissions.put(PredefinedPermission.USER_VIEW, "View users");
        permissions.put(PredefinedPermission.USER_LOCK, "Lock or unlock users");
        permissions.put(PredefinedPermission.USER_UPDATE_ROLE, "Update user roles");
        permissions.put(PredefinedPermission.SHOP_VIEW, "View shops");
        permissions.put(PredefinedPermission.SHOP_APPROVE, "Approve shops");
        permissions.put(PredefinedPermission.SHOP_REJECT, "Reject shops");
        permissions.put(PredefinedPermission.SHOP_LOCK, "Lock shops");
        permissions.put(PredefinedPermission.PROMOTION_VIEW, "View promotions");
        permissions.put(PredefinedPermission.PROMOTION_CREATE, "Create promotions");
        permissions.put(PredefinedPermission.PROMOTION_UPDATE, "Update promotions");
        permissions.put(PredefinedPermission.PROMOTION_DELETE, "Delete promotions");
        permissions.put(PredefinedPermission.NOTIFICATION_VIEW, "View notification content");
        permissions.put(PredefinedPermission.NOTIFICATION_CREATE, "Create notification content");
        permissions.put(PredefinedPermission.NOTIFICATION_UPDATE, "Update notification content");
        permissions.put(PredefinedPermission.NOTIFICATION_DELETE, "Delete notification content");
        permissions.put(PredefinedPermission.REVIEW_VIEW, "View reviews");
        permissions.put(PredefinedPermission.REVIEW_MODERATE, "Moderate reviews");
        permissions.put(PredefinedPermission.REVIEW_DELETE, "Delete reviews");
        permissions.put(PredefinedPermission.COMPLAINT_VIEW, "View complaints");
        permissions.put(PredefinedPermission.COMPLAINT_REPLY, "Reply to complaints");
        permissions.put(PredefinedPermission.COMPLAINT_RESOLVE, "Resolve complaints");
        permissions.put(PredefinedPermission.ROLE_VIEW, "View roles and permissions");
        permissions.put(PredefinedPermission.ROLE_CREATE, "Create roles");
        permissions.put(PredefinedPermission.ROLE_UPDATE, "Update roles");
        permissions.put(PredefinedPermission.ROLE_DELETE, "Delete roles");
        permissions.put(PredefinedPermission.ROLE_ASSIGN, "Assign roles to users");
        return permissions;
    }

    private Map<String, Set<String>> rolePermissions(Set<String> allPermissions) {
        Map<String, Set<String>> roles = new LinkedHashMap<>();
        roles.put(PredefinedRole.USER_ROLE, Set.of());
        roles.put(
                PredefinedRole.SELLER_ROLE,
                permissionSet(
                        PredefinedPermission.PROMOTION_VIEW,
                        PredefinedPermission.PROMOTION_CREATE,
                        PredefinedPermission.PROMOTION_UPDATE,
                        PredefinedPermission.PROMOTION_DELETE));
        roles.put(PredefinedRole.ADMIN_ROLE, new LinkedHashSet<>(allPermissions));
        roles.put(PredefinedRole.SUPER_ADMIN_ROLE, new LinkedHashSet<>(allPermissions));
        roles.put(
                PredefinedRole.PRODUCT_ADMIN_ROLE,
                permissionSet(
                        PredefinedPermission.ADMIN_ACCESS,
                        PredefinedPermission.PRODUCT_VIEW,
                        PredefinedPermission.PRODUCT_CREATE,
                        PredefinedPermission.PRODUCT_UPDATE,
                        PredefinedPermission.PRODUCT_DELETE,
                        PredefinedPermission.PRODUCT_APPROVE,
                        PredefinedPermission.PRODUCT_REJECT));
        roles.put(
                PredefinedRole.ORDER_ADMIN_ROLE,
                permissionSet(
                        PredefinedPermission.ADMIN_ACCESS,
                        PredefinedPermission.ORDER_VIEW,
                        PredefinedPermission.ORDER_UPDATE_STATUS,
                        PredefinedPermission.ORDER_CANCEL,
                        PredefinedPermission.ORDER_REFUND));
        roles.put(
                PredefinedRole.USER_ADMIN_ROLE,
                permissionSet(
                        PredefinedPermission.ADMIN_ACCESS,
                        PredefinedPermission.USER_VIEW,
                        PredefinedPermission.USER_LOCK,
                        PredefinedPermission.USER_UPDATE_ROLE,
                        PredefinedPermission.ROLE_VIEW,
                        PredefinedPermission.ROLE_ASSIGN));
        roles.put(
                PredefinedRole.SHOP_ADMIN_ROLE,
                permissionSet(
                        PredefinedPermission.ADMIN_ACCESS,
                        PredefinedPermission.SHOP_VIEW,
                        PredefinedPermission.SHOP_APPROVE,
                        PredefinedPermission.SHOP_REJECT,
                        PredefinedPermission.SHOP_LOCK));
        roles.put(
                PredefinedRole.SUPPORT_ADMIN_ROLE,
                permissionSet(
                        PredefinedPermission.ADMIN_ACCESS,
                        PredefinedPermission.COMPLAINT_VIEW,
                        PredefinedPermission.COMPLAINT_REPLY,
                        PredefinedPermission.COMPLAINT_RESOLVE));
        roles.put(
                PredefinedRole.MARKETING_ADMIN_ROLE,
                permissionSet(
                        PredefinedPermission.ADMIN_ACCESS,
                        PredefinedPermission.PROMOTION_VIEW,
                        PredefinedPermission.PROMOTION_CREATE,
                        PredefinedPermission.PROMOTION_UPDATE,
                        PredefinedPermission.PROMOTION_DELETE,
                        PredefinedPermission.NOTIFICATION_VIEW,
                        PredefinedPermission.NOTIFICATION_CREATE,
                        PredefinedPermission.NOTIFICATION_UPDATE,
                        PredefinedPermission.NOTIFICATION_DELETE));
        return roles;
    }

    private void createDefaultAdminUser(
            UserRepository userRepository, RoleRepository roleRepository, String roleName, String username) {
        if (userRepository.findByUsername(username).isPresent()) {
            return;
        }

        Role role = roleRepository.findById(roleName).orElseThrow();
        User user = User.builder()
                .username(username)
                .email(username + "@shopx.local")
                .emailVerified(true)
                .status(UserStatus.ACTIVE)
                .password(passwordEncoder.encode("admin123"))
                .roles(new LinkedHashSet<>(Set.of(role)))
                .build();

        userRepository.save(user);
        log.warn("{} user has been created with default password: admin123", username);
    }

    private Set<String> permissionSet(String... permissions) {
        return new LinkedHashSet<>(Arrays.asList(permissions));
    }

    private String roleDescription(String role) {
        return switch (role) {
            case PredefinedRole.ADMIN_ROLE -> "Admin role";
            case PredefinedRole.SUPER_ADMIN_ROLE -> "Super admin role";
            case PredefinedRole.PRODUCT_ADMIN_ROLE -> "Product admin role";
            case PredefinedRole.ORDER_ADMIN_ROLE -> "Order admin role";
            case PredefinedRole.USER_ADMIN_ROLE -> "User admin role";
            case PredefinedRole.SHOP_ADMIN_ROLE -> "Shop admin role";
            case PredefinedRole.SUPPORT_ADMIN_ROLE -> "Support admin role";
            case PredefinedRole.MARKETING_ADMIN_ROLE -> "Marketing admin role";
            case PredefinedRole.SELLER_ROLE -> "Seller role";
            default -> "User role";
        };
    }
}
