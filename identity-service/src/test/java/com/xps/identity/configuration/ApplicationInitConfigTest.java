package com.xps.identity.configuration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import com.xps.identity.constant.PredefinedPermission;
import com.xps.identity.constant.PredefinedRole;

class ApplicationInitConfigTest {

    @Test
    void sellerRoleIncludesPromotionManagementPermissions() {
        ApplicationInitConfig config = new ApplicationInitConfig(mock(PasswordEncoder.class));

        Map<String, Set<String>> rolePermissions =
                ReflectionTestUtils.invokeMethod(config, "rolePermissions", Set.of());

        assertThat(rolePermissions.get(PredefinedRole.SELLER_ROLE))
                .containsExactlyInAnyOrder(
                        PredefinedPermission.PROMOTION_VIEW,
                        PredefinedPermission.PROMOTION_CREATE,
                        PredefinedPermission.PROMOTION_UPDATE,
                        PredefinedPermission.PROMOTION_DELETE);
    }
}
