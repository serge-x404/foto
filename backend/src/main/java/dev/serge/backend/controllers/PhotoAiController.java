package dev.serge.backend.controllers;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.serge.backend.domain.User;
import dev.serge.backend.dto.AiTransformPreviewResponse;
import dev.serge.backend.dto.AiTransformRequest;
import dev.serge.backend.dto.PhotoResponse;
import dev.serge.backend.services.AiTransformService;
import dev.serge.backend.services.UserService;
import jakarta.validation.Valid;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;


@RestController 
@RequestMapping("/api/photos/{photoId}/ai")
public class PhotoAiController {
    
    private final AiTransformService aiTransformService;
    private final UserService userService;

    public PhotoAiController(AiTransformService aiTransformService, UserService userService) {
        this.aiTransformService = aiTransformService;
        this.userService = userService;
    }

    @PostMapping("/preview")
    public ResponseEntity<AiTransformPreviewResponse> preview(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable UUID photoId,
        @Valid @RequestBody AiTransformRequest request
    ) {
        User user = userService.getByEmail(userDetails.getUsername());
        return ResponseEntity.ok(aiTransformService.preview(user, photoId, request));
    }

    @PostMapping("/apply")
    public ResponseEntity<PhotoResponse> apply(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable UUID photoId,
        @Valid @RequestBody AiTransformRequest request
    ) {
        User user = userService.getByEmail(userDetails.getUsername());
        PhotoResponse photo = aiTransformService.apply(user, photoId, request);
        return ResponseEntity.ok(photo);
    }
    
    
}
