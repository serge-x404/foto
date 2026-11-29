package dev.serge.backend.dto;

public record StorageUsageResponse(
    long libraryUsedBytes,
    long libraryPhotoCount,
    Long imageKitBandwidthBytes,
    Long imagekitStorageBytes
) {
}
