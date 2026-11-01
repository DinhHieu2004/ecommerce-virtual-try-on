package com.xps.chat.configuration;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import feign.RequestTemplate;

class AuthenticationRequestInterceptorTest {

    @AfterEach
    void resetRequestContext() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void addsInternalApiKeyAndForwardsAuthorizationHeader() {
        AuthenticationRequestInterceptor interceptor = new AuthenticationRequestInterceptor();
        ReflectionTestUtils.setField(interceptor, "internalApiKey", "internal-key");

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer token");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));

        RequestTemplate template = new RequestTemplate();
        interceptor.apply(template);

        assertThat(template.headers().get("X-Internal-Api-Key")).containsExactly("internal-key");
        assertThat(template.headers().get("Authorization")).containsExactly("Bearer token");
    }

    @Test
    void addsInternalApiKeyWithoutAnIncomingHttpRequest() {
        AuthenticationRequestInterceptor interceptor = new AuthenticationRequestInterceptor();
        ReflectionTestUtils.setField(interceptor, "internalApiKey", "internal-key");

        RequestTemplate template = new RequestTemplate();
        interceptor.apply(template);

        assertThat(template.headers().get("X-Internal-Api-Key")).containsExactly("internal-key");
        assertThat(template.headers()).doesNotContainKey("Authorization");
    }
}
