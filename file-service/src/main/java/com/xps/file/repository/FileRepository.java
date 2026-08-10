package com.xps.file.repository;

import com.xps.file.dto.FileInfo;
import com.xps.file.entity.FileMgmt;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Objects;
import java.util.UUID;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@Repository
public class FileRepository {
    @Value("${app.file.storage-dir}")
    String storageDir;

    @Value("${app.file.download-prefix}")
    String urlPrefix;

    public FileInfo store(MultipartFile file) throws IOException {
        Path folder = Paths.get(storageDir).normalize().toAbsolutePath();
        Files.createDirectories(folder);

        String fileExtension = StringUtils
                .getFilenameExtension(file.getOriginalFilename());

        String fileName = Objects.isNull(fileExtension)
                ? UUID.randomUUID().toString()
                : UUID.randomUUID() + "." + fileExtension;

        Path filePath = resolveSafe(fileName);
        Path temporaryFile = Files.createTempFile(folder, "upload-", ".tmp");

        MessageDigest digest = md5();
        try {
            try (InputStream input = file.getInputStream(); DigestInputStream digested = new DigestInputStream(input, digest)) {
                Files.copy(digested, temporaryFile, StandardCopyOption.REPLACE_EXISTING);
            }
            try {
                Files.move(temporaryFile, filePath, StandardCopyOption.ATOMIC_MOVE);
            } catch (java.nio.file.AtomicMoveNotSupportedException exception) {
                Files.move(temporaryFile, filePath, StandardCopyOption.REPLACE_EXISTING);
            }
        } finally {
            Files.deleteIfExists(temporaryFile);
        }

        return FileInfo.builder()
                .name(fileName)
                .size(file.getSize())
                .contentType(file.getContentType())
                .md5Checksum(HexFormat.of().formatHex(digest.digest()))
                .path(filePath.toString())
                .url(urlPrefix + fileName)
                .build();
    }

    public Resource read(FileMgmt fileMgmt) throws IOException {
        return read(fileMgmt.getId());
    }

    public Resource read(String fileName) throws IOException {
        Path filePath = resolveSafe(fileName);
        if (!Files.exists(filePath)) {
            return null;
        }

        return new FileSystemResource(filePath);
    }

    public String resolveContentType(String fileName) throws IOException {
        Path filePath = resolveSafe(fileName);
        String contentType = Files.probeContentType(filePath);
        if (contentType != null) {
            return contentType;
        }

        String lowerName = fileName.toLowerCase();
        if (lowerName.endsWith(".png")) {
            return "image/png";
        }
        if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
            return "image/jpeg";
        }
        return "application/octet-stream";
    }

    public void delete(String fileName) throws IOException {
        Files.deleteIfExists(resolveSafe(fileName));
    }

    public boolean exists(String fileName) {
        try {
            return Files.isRegularFile(resolveSafe(fileName));
        } catch (IOException exception) {
            return false;
        }
    }

    private Path resolveSafe(String fileName) throws IOException {
        if (!StringUtils.hasText(fileName)) {
            throw new IOException("File name is required");
        }
        Path root = Paths.get(storageDir).normalize().toAbsolutePath();
        Path resolved = root.resolve(fileName).normalize().toAbsolutePath();
        if (!resolved.startsWith(root) || resolved.equals(root)) {
            throw new IOException("Invalid file path");
        }
        return resolved;
    }

    private MessageDigest md5() {
        try {
            return MessageDigest.getInstance("MD5");
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("MD5 digest is unavailable", exception);
        }
    }
}
