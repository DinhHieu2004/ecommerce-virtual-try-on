package com.xps.chat.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.xps.chat.dto.request.AiChatRequest;
import com.xps.chat.dto.response.AiChatResponse;
import com.xps.chat.exception.AppException;
import com.xps.chat.exception.ErrorCode;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class AiChatService {
    private static final String OPENROUTER_CHAT_COMPLETIONS_URL = "https://openrouter.ai/api/v1/chat/completions";
    private static final String SYSTEM_PROMPT =
            """
			Ban la tro ly AI cua san thuong mai dien tu. Tra loi bang tieng Viet, ngan gon, huu ich.
			Neu nguoi dung hoi ve don hang, thanh toan, doi tra hoac thong tin ca nhan ma ban khong co du lieu,
			hay huong dan ho mo trang/chuc nang phu hop trong he thong thay vi tu tao thong tin.
			""";

    private final RestClient restClient;
    private final String provider;
    private final String apiKey;
    private final String model;
    private final int maxTokens;

    public AiChatService(
            RestClient.Builder restClientBuilder,
            @Value("${app.ai.provider:openrouter}") String provider,
            @Value("${app.ai.timeout-seconds:20}") long timeoutSeconds,
            @Value("${app.ai.openrouter.api-key:}") String apiKey,
            @Value("${app.ai.openrouter.model:qwen/qwen3.6-plus}") String model,
            @Value("${app.ai.openrouter.max-tokens:1024}") int maxTokens) {
        this.restClient = restClientBuilder
                .requestFactory(createRequestFactory(timeoutSeconds))
                .build();
        this.provider = provider;
        this.apiKey = apiKey;
        this.model = model;
        this.maxTokens = maxTokens;
    }

    public AiChatResponse sendMessage(AiChatRequest request) {
        if (!"openrouter".equalsIgnoreCase(provider)) {
            throw new AppException(ErrorCode.AI_PROVIDER_NOT_SUPPORTED);
        }

        if (!StringUtils.hasText(apiKey)) {
            throw new AppException(ErrorCode.AI_API_KEY_NOT_CONFIGURED);
        }

        var messages = buildMessages(request);
        var openRouterRequest = new OpenRouterChatRequest(model, messages, maxTokens);

        try {
            var response = restClient
                    .post()
                    .uri(OPENROUTER_CHAT_COMPLETIONS_URL)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(openRouterRequest)
                    .retrieve()
                    .body(OpenRouterChatResponse.class);

            var answer = extractAnswer(response);

            return AiChatResponse.builder()
                    .message(answer)
                    .model(model)
                    .createdDate(Instant.now())
                    .build();
        } catch (RestClientException exception) {
            log.error("OpenRouter request failed", exception);
            throw new AppException(ErrorCode.AI_SERVICE_UNAVAILABLE);
        }
    }

    private List<OpenRouterMessage> buildMessages(AiChatRequest request) {
        var messages = new ArrayList<OpenRouterMessage>();
        messages.add(new OpenRouterMessage("system", SYSTEM_PROMPT));

        if (Objects.nonNull(request.getHistory())) {
            request.getHistory().stream()
                    .filter(turn -> isAllowedRole(turn.getRole()) && StringUtils.hasText(turn.getContent()))
                    .limit(12)
                    .map(turn -> new OpenRouterMessage(turn.getRole(), turn.getContent()))
                    .forEach(messages::add);
        }

        messages.add(new OpenRouterMessage("user", request.getMessage()));
        return messages;
    }

    private boolean isAllowedRole(String role) {
        return "user".equals(role) || "assistant".equals(role);
    }

    private String extractAnswer(OpenRouterChatResponse response) {
        if (Objects.isNull(response)
                || Objects.isNull(response.choices())
                || response.choices().isEmpty()
                || Objects.isNull(response.choices().getFirst().message())
                || !StringUtils.hasText(response.choices().getFirst().message().content())) {
            throw new AppException(ErrorCode.AI_EMPTY_RESPONSE);
        }

        return response.choices().getFirst().message().content();
    }

    private SimpleClientHttpRequestFactory createRequestFactory(long timeoutSeconds) {
        var timeout = Duration.ofSeconds(timeoutSeconds);
        var requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(timeout);
        requestFactory.setReadTimeout(timeout);
        return requestFactory;
    }

    private record OpenRouterChatRequest(
            String model, List<OpenRouterMessage> messages, @JsonProperty("max_tokens") int maxTokens) {}

    private record OpenRouterMessage(String role, String content) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record OpenRouterChatResponse(List<OpenRouterChoice> choices) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record OpenRouterChoice(OpenRouterMessageResponse message) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record OpenRouterMessageResponse(@JsonProperty("content") String content) {}
}
