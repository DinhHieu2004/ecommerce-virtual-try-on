package com.xps.profile.configuration;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.neo4j.core.Neo4jClient;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class Neo4jSchemaInitializer implements ApplicationRunner {
    private final Neo4jClient neo4jClient;

    @Override
    public void run(ApplicationArguments args) {
        neo4jClient
                .query(
                        "CREATE CONSTRAINT user_profile_user_id IF NOT EXISTS FOR (u:user_profile) REQUIRE u.userId IS UNIQUE")
                .run();
    }
}
