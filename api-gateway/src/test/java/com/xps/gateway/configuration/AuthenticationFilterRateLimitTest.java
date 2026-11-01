package com.xps.gateway.configuration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.gateway.dto.ApiResponse;
import com.xps.gateway.dto.response.IntrospectResponse;
import com.xps.gateway.service.IdentityService;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.test.util.ReflectionTestUtils;
import reactor.core.publisher.Mono;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthenticationFilterRateLimitTest {
    private final IdentityService identityService = mock(IdentityService.class);

    private AuthenticationFilter filter() {
        var filter = new AuthenticationFilter(identityService, new ObjectMapper());
        ReflectionTestUtils.setField(filter, "apiPrefix", "/api/v1");
        return filter;
    }

    @Test
    void verifiedUserIdIsAvailableToOrderRateLimiter() {
        var exchange = MockServerWebExchange.from(MockServerHttpRequest
                .post("/api/v1/order/orders/checkout")
                .header("Authorization", "Bearer test-token")
                .header("X-User-Id", "spoofed-user"));
        when(identityService.introspect("test-token")).thenReturn(Mono.just(
                ApiResponse.<IntrospectResponse>builder().result(
                        IntrospectResponse.builder().valid(true).userId("verified-user").build()).build()));
        GatewayFilterChain chain = next -> {
            assertEquals("verified-user",
                    next.getAttribute(AuthenticationFilter.AUTHENTICATED_USER_ID));
            return Mono.empty();
        };

        filter().filter(exchange, chain).block();
        assertNull(exchange.getResponse().getStatusCode());
    }

    @Test
    void invalidTokenDoesNotReachOrderRateLimiterOrBackend() {
        var exchange = MockServerWebExchange.from(MockServerHttpRequest
                .post("/api/v1/order/orders").header("Authorization", "Bearer invalid-token"));
        when(identityService.introspect("invalid-token")).thenReturn(Mono.just(
                ApiResponse.<IntrospectResponse>builder().result(
                        IntrospectResponse.builder().valid(false).userId("untrusted-user").build()).build()));
        GatewayFilterChain chain = mock(GatewayFilterChain.class);

        filter().filter(exchange, chain).block();
        assertEquals(HttpStatus.UNAUTHORIZED, exchange.getResponse().getStatusCode());
        assertNull(exchange.getAttribute(AuthenticationFilter.AUTHENTICATED_USER_ID));
        verify(chain, never()).filter(any());
    }

    @Test
    void registrationRemainsPublicButContinuesThroughRouteFilters() {
        var exchange = MockServerWebExchange.from(MockServerHttpRequest
                .post("/api/v1/identity/users/registration"));
        GatewayFilterChain chain = mock(GatewayFilterChain.class);
        when(chain.filter(exchange)).thenReturn(Mono.empty());

        filter().filter(exchange, chain).block();
        verify(chain).filter(exchange);
        verifyNoInteractions(identityService);
    }
}
