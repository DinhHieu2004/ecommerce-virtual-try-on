package com.xps.identity.service;

import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.xps.identity.constant.PredefinedRole;
import com.xps.identity.dto.request.UserCreationRequest;
import com.xps.identity.dto.request.UserUpdateRequest;
import com.xps.identity.dto.response.PageResponse;
import com.xps.identity.dto.response.UserResponse;
import com.xps.identity.entity.Role;
import com.xps.identity.entity.User;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.exception.AppException;
import com.xps.identity.exception.ErrorCode;
import com.xps.identity.kafka.dto.NotificationEvent;
import com.xps.identity.kafka.producer.NotificationProducer;
import com.xps.identity.mapper.ProfileMapper;
import com.xps.identity.mapper.UserMapper;
import com.xps.identity.repository.RoleRepository;
import com.xps.identity.repository.UserRepository;
import com.xps.identity.repository.httpclient.ProfileClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class UserService {
    UserRepository userRepository;
    RoleRepository roleRepository;
    UserMapper userMapper;
    ProfileMapper profileMapper;
    PasswordEncoder passwordEncoder;
    ProfileClient profileClient;
    NotificationProducer notificationProducer;
    AuthorizationCacheService authorizationCacheService;

    public UserResponse createUser(UserCreationRequest request) {
        User user = findPendingRegistration(request);
        if (user == null) {
            user = userMapper.toUser(request);
            if (!StringUtils.hasText(user.getUsername())) {
                user.setUsername(request.getEmail());
            }
            user.setPassword(passwordEncoder.encode(request.getPassword()));
            HashSet<Role> roles = new HashSet<>();
            roleRepository.findById(PredefinedRole.USER_ROLE).ifPresent(roles::add);

            user.setRoles(roles);
            user.setEmailVerified(false);
            user.setStatus(UserStatus.INACTIVE);
            try {
                user = userRepository.save(user);
            } catch (DataIntegrityViolationException exception) {
                user = findPendingRegistration(request);
                if (user == null) {
                    throw new AppException(ErrorCode.USER_EXISTED);
                }
            }
        }

        var profileRequest = profileMapper.toProfileCreationRequest(request);
        profileRequest.setUserId(user.getId());

        var profile = profileClient.createProfile(profileRequest);
        if (profile == null
                || profile.getCode() != 1000
                || profile.getResult() == null
                || !user.getId().equals(profile.getResult().getUserId())) {
            throw new AppException(ErrorCode.PROFILE_CREATION_FAILED);
        }

        user.setStatus(UserStatus.ACTIVE);
        user = userRepository.save(user);

        NotificationEvent notificationEvent = NotificationEvent.builder()
                .channel("EMAIL")
                .recipient(request.getEmail())
                .subject("Welcome to shop")
                .body("Hello, " + request.getUsername())
                .build();
        // send event to notify for user
        notificationProducer.send(notificationEvent);
        return normalizeAndMap(user);
    }

    private User findPendingRegistration(UserCreationRequest request) {
        User existing = userRepository
                .findByUsernameOrEmail(request.getUsername(), request.getEmail())
                .orElse(null);
        if (existing == null) {
            return null;
        }
        if (normalizeStatus(existing.getStatus()) != UserStatus.INACTIVE
                || !existing.getEmail().equalsIgnoreCase(request.getEmail())) {
            throw new AppException(ErrorCode.USER_EXISTED);
        }
        return existing;
    }

    public UserResponse getMyInfo() {
        var context = SecurityContextHolder.getContext();
        String id = context.getAuthentication().getName();

        log.info("userId: {}", id);

        User user = userRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        assertActive(user);
        return normalizeAndMap(user);
    }

    @PreAuthorize("hasAuthority('USER_UPDATE_ROLE')")
    public UserResponse updateUser(String userId, UserUpdateRequest request) {
        User user = userRepository.findById(userId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        userMapper.updateUser(user, request);
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        var roles = roleRepository.findAllById(request.getRoles());
        user.setRoles(new HashSet<>(roles));

        return normalizeAndMap(userRepository.save(user));
    }

    @PreAuthorize("hasAuthority('USER_LOCK')")
    public void deleteUser(String userId) {
        userRepository.deleteById(userId);
    }

    @PreAuthorize("hasAuthority('USER_VIEW')")
    public List<UserResponse> getUsers() {
        log.info("In method get Users");
        return userRepository.findAll().stream().map(this::normalizeAndMap).toList();
    }

    @PreAuthorize("hasAuthority('USER_VIEW')")
    public UserResponse getUser(String id) {
        return normalizeAndMap(
                userRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED)));
    }

    @PreAuthorize("hasAuthority('USER_VIEW')")
    public PageResponse<UserResponse> getAdminUsers(String search, String role, UserStatus status, int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.max(1, size);
        String normalizedSearch = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String normalizedRole = role == null ? "" : role.trim().toUpperCase(Locale.ROOT);

        List<UserResponse> filtered = userRepository.findAll().stream()
                .map(this::normalizeAndMap)
                .filter(user -> matchesSearch(user, normalizedSearch))
                .filter(user -> matchesRole(user, normalizedRole))
                .filter(user -> status == null || normalizeStatus(user.getStatus()) == status)
                .sorted(Comparator.comparing(user -> nullToEmpty(user.getUsername()), String.CASE_INSENSITIVE_ORDER))
                .toList();

        int totalElements = filtered.size();
        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / safeSize);
        int fromIndex = Math.min((safePage - 1) * safeSize, totalElements);
        int toIndex = Math.min(fromIndex + safeSize, totalElements);

        List<UserResponse> content = fromIndex >= toIndex ? List.of() : filtered.subList(fromIndex, toIndex);

        return PageResponse.<UserResponse>builder()
                .content(content)
                .page(safePage)
                .size(safeSize)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .hasNext(safePage < totalPages)
                .hasPrevious(safePage > 1 && totalElements > 0)
                .build();
    }

    @PreAuthorize("hasAuthority('USER_VIEW')")
    public UserResponse getAdminUser(String id) {
        return normalizeAndMap(
                userRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED)));
    }

    @PreAuthorize("hasAuthority('USER_LOCK')")
    public UserResponse updateUserStatus(String id, UserStatus status) {
        if (status == null) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        User user = userRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        user.setStatus(status);
        return normalizeAndMap(userRepository.save(user));
    }

    @PreAuthorize("hasAuthority('ROLE_ASSIGN')")
    public UserResponse updateUserRoles(String id, List<String> roles) {
        User user = userRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        var roleEntities = roleRepository.findAllById(roles == null ? List.of() : roles);
        user.setRoles(new HashSet<>(roleEntities));

        User savedUser = userRepository.save(user);
        authorizationCacheService.evict(savedUser.getId());
        return normalizeAndMap(savedUser);
    }

    public void assertActive(User user) {
        if (normalizeStatus(user.getStatus()) != UserStatus.ACTIVE) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
    }

    private UserResponse normalizeAndMap(User user) {
        if (user.getStatus() == null) {
            user.setStatus(UserStatus.ACTIVE);
        }
        UserResponse response = userMapper.toUserResponse(user);
        if (!StringUtils.hasText(response.getUsername())) {
            response.setUsername(StringUtils.hasText(response.getEmail()) ? response.getEmail() : response.getId());
        }
        response.setPermissions(flattenPermissions(user));
        return response;
    }

    private Set<String> flattenPermissions(User user) {
        if (user.getRoles() == null) {
            return Set.of();
        }

        return user.getRoles().stream()
                .filter(Objects::nonNull)
                .flatMap(role -> role.getPermissions() == null
                        ? Set.<String>of().stream()
                        : role.getPermissions().stream()
                                .filter(Objects::nonNull)
                                .map(permission -> permission.getName()))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private UserStatus normalizeStatus(UserStatus status) {
        return status == null ? UserStatus.ACTIVE : status;
    }

    private boolean matchesSearch(UserResponse user, String search) {
        if (search == null || search.isBlank()) {
            return true;
        }

        String roleNames = user.getRoles() == null
                ? ""
                : user.getRoles().stream()
                        .filter(Objects::nonNull)
                        .map(role -> nullToEmpty(role.getName()).toLowerCase(Locale.ROOT))
                        .collect(Collectors.joining(" "));

        return nullToEmpty(user.getUsername()).toLowerCase(Locale.ROOT).contains(search)
                || nullToEmpty(user.getEmail()).toLowerCase(Locale.ROOT).contains(search)
                || nullToEmpty(user.getId()).toLowerCase(Locale.ROOT).contains(search)
                || roleNames.contains(search);
    }

    private boolean matchesRole(UserResponse user, String role) {
        if (role == null || role.isBlank() || "ALL".equals(role)) {
            return true;
        }

        boolean isAdmin = user.getRoles() != null
                && user.getRoles().stream().filter(Objects::nonNull).anyMatch(item -> "ADMIN"
                        .equalsIgnoreCase(item.getName()));
        if ("ADMIN".equals(role)) {
            return isAdmin;
        }
        if ("USER".equals(role)) {
            return !isAdmin;
        }

        return user.getRoles() != null
                && user.getRoles().stream()
                        .filter(Objects::nonNull)
                        .anyMatch(item -> role.equalsIgnoreCase(item.getName()));
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }
}
