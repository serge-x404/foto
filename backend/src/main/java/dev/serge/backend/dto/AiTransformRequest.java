package dev.serge.backend.dto;

import dev.serge.backend.domain.AiTransformType;
import jakarta.validation.constraints.NotNull;

public record AiTransformRequest(
    @NotNull AiTransformType type,
    String prompt,
    Integer width,
    Integer height,
    String focusObject
) {
}
