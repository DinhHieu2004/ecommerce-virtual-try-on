FROM maven:3.9.9-eclipse-temurin-21 AS build

ARG SERVICE
WORKDIR /workspace

COPY ${SERVICE}/pom.xml ./pom.xml
RUN mvn -B -DskipTests dependency:go-offline

COPY ${SERVICE}/src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

RUN useradd --system --uid 10001 spring
COPY --from=build /workspace/target/*.jar app.jar

USER spring
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
