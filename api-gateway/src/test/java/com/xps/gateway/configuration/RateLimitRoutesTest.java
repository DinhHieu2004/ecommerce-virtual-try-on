package com.xps.gateway.configuration;

import java.io.IOException;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.cloud.gateway.config.GatewayProperties;
import org.springframework.cloud.gateway.route.RouteDefinition;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitRoutesTest {
    private List<RouteDefinition> routes() throws IOException {
        var environment = new MockEnvironment();
        for (var source : new YamlPropertySourceLoader()
                .load("application", new ClassPathResource("application.yaml"))) {
            environment.getPropertySources().addLast(source);
        }
        return Binder.get(environment).bind("spring.cloud.gateway", GatewayProperties.class)
                .get().getRoutes();
    }

    @Test
    void identitySpecificRoutesComeBeforeCatchAllAndOnlyLimitPost() throws IOException {
        var routes = routes();
        int catchAll = indexOf(routes, "identity_service");
        for (String id : List.of("identity_login", "identity_register", "identity_forgot_password")) {
            int index = indexOf(routes, id);
            assertTrue(index < catchAll, id);
            var route = routes.get(index);
            assertEquals("http://localhost:8080", route.getUri().toString());
            assertTrue(route.getPredicates().stream().anyMatch(predicate ->
                    predicate.getName().equals("Method") && predicate.getArgs().containsValue("POST")));
            assertTrue(route.getFilters().stream().anyMatch(filter ->
                    filter.getName().equals("RequestRateLimiter")
                            && "#{@ipKeyResolver}".equals(filter.getArgs().get("key-resolver"))));
        }
    }

    @Test
    void orderCreationEndpointsShareLimitedRouteBeforeOrderCatchAll() throws IOException {
        var routes = routes();
        var route = routes.get(indexOf(routes, "order_create"));
        assertTrue(indexOf(routes, "order_create") < indexOf(routes, "order_service"));
        assertTrue(route.getPredicates().stream().anyMatch(predicate ->
                predicate.getName().equals("Path")
                        && predicate.getArgs().containsValue("/api/v1/order/orders")
                        && predicate.getArgs().containsValue("/api/v1/order/orders/checkout")));
        var limiter = route.getFilters().stream()
                .filter(filter -> filter.getName().equals("RequestRateLimiter")).findFirst().orElseThrow();
        assertEquals("#{@userKeyResolver}", limiter.getArgs().get("key-resolver"));
        assertEquals("50", limiter.getArgs().get("redis-rate-limiter.burstCapacity"));
        assertEquals("10", limiter.getArgs().get("redis-rate-limiter.requestedTokens"));
    }

    private int indexOf(List<RouteDefinition> routes, String id) {
        for (int index = 0; index < routes.size(); index++) {
            if (id.equals(routes.get(index).getId())) {
                return index;
            }
        }
        throw new AssertionError("Missing route " + id);
    }
}
