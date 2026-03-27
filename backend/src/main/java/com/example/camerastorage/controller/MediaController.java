package com.example.camerastorage.controller;

import com.example.camerastorage.model.Media;
import com.example.camerastorage.service.MediaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/media")
@CrossOrigin(origins = "*") // Allow React to connect
public class MediaController {

    @Autowired
    private MediaService mediaService;

    @PostMapping("/upload")
    public ResponseEntity<String> uploadMedia(@RequestParam("file") MultipartFile file) {
        try {
            Media media = mediaService.storeMedia(file);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body("File uploaded successfully: " + media.getName());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Could not upload file: " + file.getOriginalFilename() + ". Error: " + e.getMessage());
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<byte[]> getMedia(@PathVariable Long id) {
        return mediaService.getMedia(id)
                .map(media -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + media.getName() + "\"")
                        .contentType(MediaType.parseMediaType(media.getType()))
                        .body(media.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/list")
    public ResponseEntity<List<MediaInfo>> listAllMedia() {
        List<MediaInfo> mediaList = mediaService.getAllMedia().stream()
                .map(media -> new MediaInfo(media.getId(), media.getName(), media.getType()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(mediaList);
    }

    public record MediaInfo(Long id, String name, String type) {}
}
