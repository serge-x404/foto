package dev.serge.backend.config;

@ConfigurationProperties(prefix = "app.cors")
public record CorsProperties(
    String allowedOrigins
) {
    
}
