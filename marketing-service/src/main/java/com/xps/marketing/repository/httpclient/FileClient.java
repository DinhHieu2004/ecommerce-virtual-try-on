package com.xps.marketing.repository.httpclient;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;

import com.xps.marketing.configuration.FeignConfiguration;
import com.xps.marketing.dto.ApiResponse;
import com.xps.marketing.dto.response.FileUploadResponse;

@FeignClient(name = "file-service", url = "${services.file.url}", configuration = FeignConfiguration.class)
public interface FileClient {
    @PostMapping(value = "/media/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ApiResponse<FileUploadResponse> uploadMedia(@RequestPart("file") MultipartFile file);
}
