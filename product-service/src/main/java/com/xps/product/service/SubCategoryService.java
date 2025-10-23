package com.xps.product.service;

import com.xps.product.Entity.Image;
import com.xps.product.Entity.Product;
import com.xps.product.Entity.SubCategory;
import com.xps.product.dto.request.SubCategoryCreateRequest;
import com.xps.product.dto.response.ProductResponse;
import com.xps.product.dto.response.SubCategoryResponse;
import com.xps.product.mapper.SubCategoryMapper;
import com.xps.product.repository.SubCategoryRepository;
import com.xps.product.repository.httpClient.FileClient;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class SubCategoryService {
     SubCategoryRepository subCategoryRepository;
     SubCategoryMapper subCategoryMapper;
     FileClient fileClient;

     public List<SubCategoryResponse> getAllSubCategory() {
          List<SubCategory> subCategories = subCategoryRepository.findAll();
          return subCategories.stream().map(subCategoryMapper::toSubCategoryResponse).toList();
     }

     public SubCategoryResponse createSubCategory(SubCategoryCreateRequest request, MultipartFile file){

          SubCategory subCategory = subCategoryMapper.toSubCategory(request);

          //call file service to upload file
          var response = fileClient.uploadMedia(file);

          subCategory.setImageUrl(response.getResult().getUrl());
          return subCategoryMapper.toSubCategoryResponse(subCategoryRepository.save(subCategory));

     }


}
