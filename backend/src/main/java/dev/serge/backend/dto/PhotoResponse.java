package dev.serge.backend.dto;

import java.time.Instant;
import java.util.UUID;

import dev.serge.backend.domain.AiTransformType;
import dev.serge.backend.domain.PhotoStatus;

public record PhotoResponse(
    UUID id,
    String imageKitField,
    String fileName,
    String url,
    String thumbnailUrl,
    String mimeType,
    Long sizeBytes,
    Integer width,
    Integer height,
    PhotoStatus status,
    Instant createdAt,
    Instant deletedAt,
    UUID parentPhotoId,
    AiTransformType aiTransformType
) {
}
