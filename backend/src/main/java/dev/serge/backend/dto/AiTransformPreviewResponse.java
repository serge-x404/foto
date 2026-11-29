package dev.serge.backend.dto;

import dev.serge.backend.domain.AiTransformType;

public record AiTransformPreviewResponse(
    String previewUrl,
    AiTransformType type,
    String transformChain
) {
}
