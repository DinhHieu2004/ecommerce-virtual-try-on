package com.xps.notification.repository.httpclient;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;

import com.xps.notification.configuration.FeignConfiguration;
import com.xps.notification.dto.ApiResponse;
import com.xps.notification.dto.response.FileResponse;

@FeignClient(
        name = "file-client",
        url = "${app.services.file:http://localhost:8084/file}",
        configuration = FeignConfiguration.class)
public interface FileClient {
    @PostMapping(value = "/media/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ApiResponse<FileResponse> uploadMedia(@RequestPart("file") MultipartFile file);
}
