package com.xps.gateway.configuration;

import java.net.InetSocketAddress;

import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.support.ServerWebExchangeUtils;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitingConfigurationTest {
    private final RateLimitingConfiguration configuration = new RateLimitingConfiguration();

    private MockServerWebExchange exchange(String routeId) {
        var exchange = MockServerWebExchange.from(MockServerHttpRequest
                .post("/api/v1/identity/auth/token")
                .remoteAddress(new InetSocketAddress("127.0.0.1", 12345)));
        exchange.getAttributes().put(ServerWebExchangeUtils.GATEWAY_ROUTE_ATTR,
                Route.async().id(routeId).uri("http://localhost:8080")
                        .asyncPredicate(request -> reactor.core.publisher.Mono.just(true)).build());
        return exchange;
    }

    @Test
    void ipBucketsAreIndependentForEachRoute() {
        assertEquals("identity_login:ip:127.0.0.1",
                configuration.ipKeyResolver().resolve(exchange("identity_login")).block());
        assertEquals("identity_register:ip:127.0.0.1",
                configuration.ipKeyResolver().resolve(exchange("identity_register")).block());
    }

    @Test
    void forwardedHeaderDoesNotAllowSpoofingTheIpBucket() {
        var exchange = exchange("identity_login");
        var forwardedExchange = exchange.mutate().request(exchange.getRequest().mutate()
                .header("X-Forwarded-For", "10.0.0.99").build()).build();
        assertEquals("identity_login:ip:127.0.0.1",
                configuration.ipKeyResolver().resolve(forwardedExchange).block());
    }

    @Test
    void missingRemoteAddressDeniesEmptyKey() {
        var exchange = MockServerWebExchange.from(MockServerHttpRequest.post("/login"));
        assertNull(configuration.ipKeyResolver().resolve(exchange).block());
    }

    @Test
    void orderKeyUsesTrustedUserIdNotClientHeader() {
        var exchange = exchange("order_create");
        exchange.getAttributes().put(AuthenticationFilter.AUTHENTICATED_USER_ID, "buyer-1");
        assertEquals("order_create:user:buyer-1",
                configuration.userKeyResolver().resolve(exchange).block());
        exchange.getAttributes().put(AuthenticationFilter.AUTHENTICATED_USER_ID, "buyer-2");
        assertEquals("order_create:user:buyer-2",
                configuration.userKeyResolver().resolve(exchange).block());
    }

    @Test
    void missingOrBlankUserIdDeniesEmptyKey() {
        var exchange = exchange("order_create");
        assertNull(configuration.userKeyResolver().resolve(exchange).block());
        exchange.getAttributes().put(AuthenticationFilter.AUTHENTICATED_USER_ID, " ");
        assertNull(configuration.userKeyResolver().resolve(exchange).block());
    }
}
