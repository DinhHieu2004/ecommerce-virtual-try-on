package com.xps.product.repository.httpClient;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;

import com.xps.product.configuration.AuthenticationRequestInterceptor;
import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.response.FileResponse;

@FeignClient(
        name = "file-service",
        url = "${app.services.file.url}",
        configuration = {AuthenticationRequestInterceptor.class})
public interface FileClient {

    @PostMapping(value = "/media/uploads", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ApiResponse<List<FileResponse>> uploadMedias(@RequestPart("files") MultipartFile[] files);

    @PostMapping(value = "/media/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ApiResponse<FileResponse> uploadMedia(@RequestPart("file") MultipartFile files);
}
