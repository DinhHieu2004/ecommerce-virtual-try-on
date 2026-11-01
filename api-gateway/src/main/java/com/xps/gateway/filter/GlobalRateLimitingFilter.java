package com.xps.gateway.filter;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.cloud.gateway.filter.ratelimit.RedisRateLimiter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;

@Component
public class GlobalRateLimitingFilter implements GlobalFilter, Ordered {
    private static final String LIMITER_ID = "global";
    private final RedisRateLimiter limiter;

    public GlobalRateLimitingFilter(@Qualifier("globalRedisRateLimiter") RedisRateLimiter limiter) {
        this.limiter = limiter;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        if (exchange.getRequest().getMethod() == HttpMethod.OPTIONS) {
            return chain.filter(exchange);
        }
        var address = exchange.getRequest().getRemoteAddress();

        if (address == null || address.getAddress() == null) {
            exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
            return exchange.getResponse().setComplete();
        }
        String ip = address.getAddress().getHostAddress();

        String key = "global:ip:" + ip;
        return limiter.isAllowed(LIMITER_ID, key)
                .flatMap(result -> {
                    if (result.isAllowed()) {
                        return chain.filter(exchange);
                    }

                    var response = exchange.getResponse();
                    response.setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
                    response.getHeaders().setContentType(
                            MediaType.APPLICATION_JSON);

                    byte[] body = """
                            {"code":1429,"message":"Too many requests"}
                            """.getBytes(StandardCharsets.UTF_8);

                    return response.writeWith(Mono.just(
                            response.bufferFactory().wrap(body)));
                });
    }

    @Override
    public int getOrder() {
        return -2;
    }
}
