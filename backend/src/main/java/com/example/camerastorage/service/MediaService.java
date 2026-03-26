package com.example.camerastorage.service;

import com.example.camerastorage.model.Media;
import com.example.camerastorage.repository.MediaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@Service
public class MediaService {

    @Autowired
    private MediaRepository mediaRepository;

    public Media storeMedia(MultipartFile file) throws IOException {
        String fileName = file.getOriginalFilename();
        String fileType = file.getContentType();
        byte[] data = file.getBytes();

        Media media = Media.builder()
                .name(fileName)
                .type(fileType)
                .data(data)
                .build();

        return mediaRepository.save(media);
    }

    public Optional<Media> getMedia(Long id) {
        return mediaRepository.findById(id);
    }

    public List<Media> getAllMedia() {
        return mediaRepository.findAllByOrderByIdDesc();
    }
}
