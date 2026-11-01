package com.xps.gateway.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.cloud.gateway.filter.ratelimit.RedisRateLimiter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import reactor.core.publisher.Mono;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.support.ServerWebExchangeUtils;

@Configuration
public class RateLimitingConfiguration {

    @Value("${app.rate-limit.global.replenish-rate}")
    private int replenishRate;

    @Value("${app.rate-limit.global.burst-capacity}")
    private int burstCapacity;

    @Value("${app.rate-limit.global.requested-tokens}")
    private int requestedTokens;

    @Bean
    KeyResolver ipKeyResolver() {
        return exchange -> {
            var address = exchange.getRequest().getRemoteAddress();
            if (address == null || address.getAddress() == null) {
                return Mono.empty();
            }
            Route route = exchange.getAttribute(ServerWebExchangeUtils.GATEWAY_ROUTE_ATTR);
            String namespace = route == null ? "unknown-route" : route.getId();
            return Mono.just(namespace + ":ip:" + address.getAddress().getHostAddress());
        };
    }
    @Bean
    KeyResolver userKeyResolver() {
        return exchange -> {
            String userId = exchange.getAttribute(
                    AuthenticationFilter.AUTHENTICATED_USER_ID);

            if (userId == null || userId.isBlank()) {
                return Mono.empty();
            }

            Route route = exchange.getAttribute(
                    ServerWebExchangeUtils.GATEWAY_ROUTE_ATTR);

            String namespace = route == null
                    ? "unknown-route"
                    : route.getId();

            return Mono.just(namespace + ":user:" + userId);
        };
    }

   @Bean
    RedisRateLimiter globalRedisRateLimiter(){
        return new RedisRateLimiter(
                replenishRate,
                burstCapacity,
                requestedTokens);
   }
}
