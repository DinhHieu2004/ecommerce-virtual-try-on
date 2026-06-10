package com.xps.file.service;

import com.xps.file.dto.response.FileData;
import com.xps.file.dto.response.FileResponse;
import com.xps.file.exception.AppException;
import com.xps.file.exception.ErrorCode;
import com.xps.file.mapper.FileMgmtMapper;
import com.xps.file.repository.FileMgmtRepository;
import com.xps.file.repository.FileRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class FileService {
    FileRepository fileRepository;
    FileMgmtRepository fileMgmtRepository;

    FileMgmtMapper fileMgmtMapper;

    public FileResponse uploadFile(MultipartFile file) throws IOException {
        // Store file
        var fileInfo = fileRepository.store(file);

        // Create file management info
        var fileMgmt = fileMgmtMapper.toFileMgmt(fileInfo);
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getName() != null) {
            fileMgmt.setOwnerId(authentication.getName());
        }

        fileMgmt = fileMgmtRepository.save(fileMgmt);

        return FileResponse.builder()
                .originalFileName(file.getOriginalFilename())
                .url(fileInfo.getUrl())
                .build();
    }
    public List<FileResponse> UploadMultipleFiles(MultipartFile[] files) {
        return Arrays.stream(files).map(file -> {
            try{
                return uploadFile(file);
            }catch (IOException e){
                throw new RuntimeException("Error uploading file" + file.getOriginalFilename(), e);
            }
        }).toList();
    }

    public FileData download(String fileName) throws IOException {
        var resource = fileRepository.read(fileName);
        if (resource == null) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }

        return new FileData(fileRepository.resolveContentType(fileName), resource);
    }
}
