package dev.serge.backend.services;

import java.util.Set;
import java.util.UUID;


import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.serge.backend.domain.AiTransformType;
import dev.serge.backend.domain.Photo;
import dev.serge.backend.domain.PhotoStatus;
import dev.serge.backend.domain.User;
import dev.serge.backend.dto.PageResponse;
import dev.serge.backend.dto.PhotoResponse;
import dev.serge.backend.exception.BadRequestException;
import dev.serge.backend.exception.ResourceNotFoundException;
import dev.serge.backend.repository.PhotoRepository;
import io.imagekit.models.files.FileUploadResponse;

@Service 
public class PhotoService {
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/heic",
        "image/heif"
    );

    private final PhotoRepository photoRepository;
    private final ImageKitService imageKitService;

    public PhotoService(PhotoRepository photoRepository, ImageKitService imageKitService) {
        this.photoRepository = photoRepository;
        this.imageKitService = imageKitService;
    }

    @Transactional(readOnly = true)
    public PageResponse<PhotoResponse> listPhotos(User user, PhotoStatus status, Pageable pageable) {
        Page<Photo> page = photoRepository.findByUserIdAndStatus(user.getId(), status, pageable);
        return toPageResponse(page);
    }

    @Transactional(readOnly = true)
    public PhotoResponse getPhoto(User user, UUID photoId) {
        Photo photo = photoRepository.findByIdAndUserId(photoId, user.getId())
            .orElseThrow(() -> new ResourceNotFoundException("Photo not found"));

        return toPhotoResponse(photo);
    }

    @Transactional 
    public PhotoResponse createDerivedPhoto(
        User user,
        Photo sourcePhoto,
        FileUploadResponse uploadResponse,
        AiTransformType transformType
    ) {
        String fileId = uploadResponse.fileId()
            .orElseThrow(() -> new BadRequestException("Imagekit did not return a file id"));
        
        String url = uploadResponse.url()
            .orElseThrow(() -> new BadRequestException("Imagekit did not return a file url"));

        String thumbnailUrl = uploadResponse.thumbnailUrl()
            .orElse(imageKitService.buildThumbnailUrlFromUrl(url));

        Photo photo = Photo.builder()
            .user(user)
            .imagekitFileId(fileId)
            .fileName(uploadResponse.name().orElse(sourcePhoto.getFileName()))
            .url(url)
            .thumbnailUrl(thumbnailUrl)
            .mimeType(uploadResponse.fileType().orElse(sourcePhoto.getMimeType()))
            .sizeBytes(uploadResponse.size().map(Double::longValue).orElse(0L))
            .width(uploadResponse.width().map(Double::intValue).orElse(sourcePhoto.getWidth()))
            .height(uploadResponse.height().map(Double::intValue).orElse(sourcePhoto.getHeight()))
            .status(PhotoStatus.ACTIVE)
            .parentPhotoId(sourcePhoto.getId())
            .aiTransformType(transformType)
            .build();

            return toPhotoResponse(photoRepository.save(photo));
    }

    private PageResponse<PhotoResponse> toPageResponse(Page<Photo> page) {
        return new PageResponse<>(
            page.getContent().stream().map(this::toPhotoResponse).toList(),
            page.getNumber(),
            page.getSize(),
            page.getTotalElements(),
            page.getTotalPages(),
            page.isLast()
        );
    }

    public PhotoResponse toPhotoResponse(Photo photo) {
        return new PhotoResponse(
            photo.getId(),
            photo.getImagekitFileId(),
            photo.getFileName(),
            photo.getUrl(),
            photo.getThumbnailUrl(),
            photo.getMimeType(),
            photo.getSizeBytes(),
            photo.getWidth(),
            photo.getHeight(),
            photo.getStatus(),
            photo.getCreatedAt(),
            photo.getDeletedAt(),
            photo.getParentPhotoId(),
            photo.getAiTransformType()
        );
    }
}
