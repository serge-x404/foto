package dev.serge.backend.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.imagekit.client.ImageKitClient;
import io.imagekit.client.okhttp.ImageKitOkHttpClient;

@Configuration 
@EnableConfigurationProperties(ImageKitProperties.class)
public class ImageKitConfig {

    @Bean 
    ImageKitClient imageKitClient(ImageKitProperties properties) {
        if (!properties.isConfigured()) {
            throw new IllegalStateException(
                "Imagekit is not configured. Set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT"
            );
        }

        return ImageKitOkHttpClient.builder().privateKey(properties.privateKey()).build();
    }
    
}
