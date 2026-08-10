package com.xps.file.service;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.xps.file.dto.FileInfo;
import com.xps.file.dto.response.FileData;
import com.xps.file.dto.response.FileResponse;
import com.xps.file.entity.FileMgmt;
import com.xps.file.entity.FileStatus;
import com.xps.file.exception.AppException;
import com.xps.file.exception.ErrorCode;
import com.xps.file.repository.FileMgmtRepository;
import com.xps.file.repository.FileRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class FileService {
    FileRepository fileRepository;
    FileMgmtRepository fileMgmtRepository;

    public FileResponse uploadFile(MultipartFile file) throws IOException {
        validateFile(file);
        FileInfo stored = fileRepository.store(file);
        try {
            fileMgmtRepository.save(toMetadata(file, stored));
            return toResponse(file, stored);
        } catch (RuntimeException exception) {
            fileRepository.delete(stored.getName());
            throw exception;
        }
    }

    public List<FileResponse> uploadMultipleFiles(MultipartFile[] files) throws IOException {
        if (files == null || files.length == 0) {
            throw new AppException(ErrorCode.FILE_INVALID);
        }
        List<FileInfo> storedFiles = new ArrayList<>();
        List<FileMgmt> metadata = new ArrayList<>();
        try {
            for (MultipartFile file : files) {
                validateFile(file);
                FileInfo stored = fileRepository.store(file);
                storedFiles.add(stored);
                metadata.add(toMetadata(file, stored));
            }
            fileMgmtRepository.saveAll(metadata);
            List<FileResponse> responses = new ArrayList<>();
            for (int index = 0; index < files.length; index++) {
                responses.add(toResponse(files[index], storedFiles.get(index)));
            }
            return responses;
        } catch (Exception exception) {
            compensateBatch(metadata, storedFiles);
            if (exception instanceof IOException ioException) throw ioException;
            if (exception instanceof RuntimeException runtimeException) throw runtimeException;
            throw new IOException("Batch upload failed", exception);
        }
    }

    public FileData download(String fileName) throws IOException {
        var resource = fileRepository.read(fileName);
        FileMgmt metadata = findMetadata(fileName);

        if (resource == null) {
            updateStatus(metadata, FileStatus.MISSING);
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }

        // Documents created before FileStatus was introduced have status=null. The
        // physical file remains readable, so repair that legacy metadata lazily
        // instead of turning every existing image URL into a 404.
        updateStatus(metadata, FileStatus.READY);
        String contentType = metadata != null && StringUtils.hasText(metadata.getContentType())
                ? metadata.getContentType()
                : fileRepository.resolveContentType(fileName);
        return new FileData(contentType, resource);
    }

    @Scheduled(cron = "${app.file.reconcile-cron:0 0 4 * * *}")
    public void reconcileMissingFiles() {
        fileMgmtRepository.findAll().forEach(metadata -> {
            FileStatus actual = fileRepository.exists(metadata.getId()) ? FileStatus.READY : FileStatus.MISSING;
            if (metadata.getStatus() != actual) {
                metadata.setStatus(actual);
                fileMgmtRepository.save(metadata);
            }
        });
    }

    private FileMgmt toMetadata(MultipartFile original, FileInfo stored) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String ownerId = authentication == null ? null : authentication.getName();
        return FileMgmt.builder()
                .id(stored.getName())
                .ownerId(ownerId)
                .originalFileName(original.getOriginalFilename())
                .url(stored.getUrl())
                .contentType(stored.getContentType())
                .size(stored.getSize())
                .md5Checksum(stored.getMd5Checksum())
                .path(stored.getPath())
                .status(FileStatus.READY)
                .createdAt(Instant.now())
                .build();
    }

    private FileResponse toResponse(MultipartFile original, FileInfo stored) {
        return FileResponse.builder()
                .originalFileName(original.getOriginalFilename())
                .url(stored.getUrl())
                .build();
    }

    private void compensateBatch(List<FileMgmt> metadata, List<FileInfo> storedFiles) {
        try {
            fileMgmtRepository.deleteAll(metadata);
        } catch (RuntimeException exception) {
            log.error("Unable to remove metadata after failed batch upload", exception);
        }
        storedFiles.forEach(stored -> {
            try {
                fileRepository.delete(stored.getName());
            } catch (IOException exception) {
                log.error("Unable to remove file {} after failed batch upload", stored.getName(), exception);
            }
        });
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new AppException(ErrorCode.FILE_INVALID);
    }

    private FileMgmt findMetadata(String fileName) {
        try {
            return fileMgmtRepository.findById(fileName).orElse(null);
        } catch (RuntimeException exception) {
            log.warn("Unable to read metadata for file {}; serving decision will use physical storage", fileName, exception);
            return null;
        }
    }

    private void updateStatus(FileMgmt metadata, FileStatus status) {
        if (metadata == null || metadata.getStatus() == status) {
            return;
        }
        try {
            metadata.setStatus(status);
            fileMgmtRepository.save(metadata);
        } catch (RuntimeException exception) {
            log.warn("Unable to update file {} status to {}", metadata.getId(), status, exception);
        }
    }
}
