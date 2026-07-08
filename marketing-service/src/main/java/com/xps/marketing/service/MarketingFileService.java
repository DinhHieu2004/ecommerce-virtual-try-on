package com.xps.marketing.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.xps.marketing.dto.response.FileUploadResponse;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;
import com.xps.marketing.repository.httpclient.FileClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class MarketingFileService {
    FileClient fileClient;

    public FileUploadResponse uploadImage(MultipartFile file) {
        var response = fileClient.uploadMedia(file);
        if (response == null
                || response.getResult() == null
                || response.getResult().getUrl() == null) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
        return response.getResult();
    }
}
