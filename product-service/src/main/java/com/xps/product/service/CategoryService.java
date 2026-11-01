package com.xps.product.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.product.dto.request.AdminCategoryRequest;
import com.xps.product.dto.request.CategoryRequest;
import com.xps.product.dto.response.AdminCategoryResponse;
import com.xps.product.dto.response.CategoryResponse;
import com.xps.product.entity.Category;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.mapper.CategoryMapper;
import com.xps.product.repository.CategoryRepository;
import com.xps.product.repository.ProductRepository;
import com.xps.product.repository.httpClient.FileClient;
import com.xps.product.service.cache.CategoryCache;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class CategoryService {
    CategoryRepository categoryRepository;
    CategoryMapper categoryMapper;
    ProductRepository productRepository;
    FileClient fileClient;
    ObjectMapper objectMapper;
    CategoryCache categoryCache;

    public List<CategoryResponse> getAll() {

        return categoryCache.getAll();
    }

    public List<AdminCategoryResponse> getAdminTree() {
        return toTree(loadSortedCategories());
    }

    public AdminCategoryResponse getAdminCategory(String categoryId) {
        return toAdminResponse(findCategory(categoryId));
    }

    @CacheEvict(cacheNames = "productCategories", allEntries = true)
    @Transactional
    public AdminCategoryResponse createAdminCategory(AdminCategoryRequest request) {
        Category category = new Category();
        applyAdminRequest(category, request, null);
        categoryRepository.save(category);
        normalizeAndSave();
        return toAdminResponse(findCategory(category.getCategoryId()));
    }

    @CacheEvict(cacheNames = "productCategories", allEntries = true)
    @Transactional
    public AdminCategoryResponse updateAdminCategory(String categoryId, AdminCategoryRequest request) {
        Category category = findCategory(categoryId);
        applyAdminRequest(category, request, categoryId);
        categoryRepository.save(category);
        normalizeAndSave();
        return toAdminResponse(findCategory(categoryId));
    }

    @CacheEvict(cacheNames = "productCategories", allEntries = true)
    @Transactional
    public void deleteAdminCategory(String categoryId) {
        Category category = findCategory(categoryId);
        boolean hasChildren = categoryRepository.findAll().stream()
                .anyMatch(item -> item.getParent() != null
                        && categoryId.equals(item.getParent().getCategoryId()));
        if (hasChildren) {
            throw new AppException(ErrorCode.CATEGORY_HAS_CHILDREN);
        }
        if (productRepository.existsByCategory_CategoryId(categoryId)) {
            throw new AppException(ErrorCode.CATEGORY_HAS_PRODUCTS);
        }
        categoryRepository.delete(category);
    }

    @CacheEvict(cacheNames = "productCategories", allEntries = true)
    @Transactional
    public CategoryResponse createCategory(CategoryRequest request, MultipartFile image) {
        Category category = categoryMapper.toCategory(request);
        if (image != null && !image.isEmpty()) {
            log.info("Uploading category image for {}", request.getCategoryName());
            var response = fileClient.uploadMedia(image);
            category.setUrlImage(response.getResult().getUrl());
        }
        category.setLevel(0);
        category.setCategoryPath(request.getCategoryName());
        category.setTryOnType(normalizeTryOnType(request.getTryOnType()));

        Category saved = categoryRepository.save(category);
        return categoryMapper.toCategoryResponse(saved);
    }

    private void applyAdminRequest(Category category, AdminCategoryRequest request, String currentCategoryId) {
        if (request == null
                || request.getCategoryName() == null
                || request.getCategoryName().isBlank()) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        String normalizedName = request.getCategoryName().trim();
        boolean duplicated = categoryRepository.findAll().stream().anyMatch(item -> {
            if (!normalizedName.equalsIgnoreCase(item.getCategoryName())) {
                return false;
            }
            return currentCategoryId == null || !currentCategoryId.equals(item.getCategoryId());
        });
        if (duplicated) {
            throw new AppException(ErrorCode.CATEGORY_ALREADY_EXISTS);
        }

        category.setCategoryName(normalizedName);
        category.setUrlImage(request.getUrlImage());
        category.setTryOnType(normalizeTryOnType(request.getTryOnType()));
        Category parent = resolveParent(request.getParentId(), currentCategoryId);
        category.setParent(parent);
    }

    private Category resolveParent(String parentId, String currentCategoryId) {
        if (parentId == null || parentId.isBlank()) {
            return null;
        }
        if (Objects.equals(parentId, currentCategoryId)) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        return findCategory(parentId);
    }

    private Category findCategory(String categoryId) {
        return categoryRepository
                .findById(categoryId)
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));
    }

    private List<Category> loadSortedCategories() {
        return categoryRepository.findAll().stream()
                .sorted(Comparator.comparing(Category::getCategoryName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    private void normalizeAndSave() {
        List<Category> categories = categoryRepository.findAll();
        Map<String, Category> byId = new HashMap<>();
        for (Category category : categories) {
            byId.put(category.getCategoryId(), category);
        }

        Map<String, List<Category>> childrenByParent = new LinkedHashMap<>();
        for (Category category : categories) {
            Category parent = category.getParent();
            if (parent != null && parent.getCategoryId() != null) {
                Category managedParent = byId.get(parent.getCategoryId());
                if (managedParent == null) {
                    throw new AppException(ErrorCode.CATEGORY_NOT_FOUND);
                }
                category.setParent(managedParent);
                childrenByParent
                        .computeIfAbsent(managedParent.getCategoryId(), key -> new ArrayList<>())
                        .add(category);
            } else {
                category.setParent(null);
            }
        }

        List<Category> roots = categories.stream()
                .filter(category -> category.getParent() == null)
                .sorted(Comparator.comparing(Category::getCategoryName, String.CASE_INSENSITIVE_ORDER))
                .toList();
        for (Category root : roots) {
            normalizeNode(root, null, 0, childrenByParent);
        }

        categoryRepository.saveAll(categories);
    }

    private void normalizeNode(
            Category category, String parentPath, int level, Map<String, List<Category>> childrenByParent) {
        category.setLevel(level);
        category.setCategoryPath(
                parentPath == null || parentPath.isBlank()
                        ? category.getCategoryName()
                        : parentPath + " > " + category.getCategoryName());

        List<Category> children = childrenByParent.getOrDefault(category.getCategoryId(), List.of());
        children.stream()
                .sorted(Comparator.comparing(Category::getCategoryName, String.CASE_INSENSITIVE_ORDER))
                .forEach(child -> normalizeNode(child, category.getCategoryPath(), level + 1, childrenByParent));
    }

    private List<AdminCategoryResponse> toTree(List<Category> categories) {
        Map<String, AdminCategoryResponse> responseById = new LinkedHashMap<>();
        for (Category category : categories) {
            responseById.put(category.getCategoryId(), toAdminResponseShallow(category));
        }

        List<AdminCategoryResponse> roots = new ArrayList<>();
        for (Category category : categories) {
            AdminCategoryResponse response = responseById.get(category.getCategoryId());
            if (category.getParent() == null) {
                roots.add(response);
                continue;
            }
            AdminCategoryResponse parent = responseById.get(category.getParent().getCategoryId());
            if (parent != null) {
                parent.getChildren().add(response);
            }
        }
        return roots;
    }

    private AdminCategoryResponse toAdminResponse(Category category) {
        Map<String, Category> byId = new HashMap<>();
        for (Category item : categoryRepository.findAll()) {
            byId.put(item.getCategoryId(), item);
        }

        Map<String, AdminCategoryResponse> responseById = new LinkedHashMap<>();
        for (Category item : byId.values()) {
            responseById.put(item.getCategoryId(), toAdminResponseShallow(item));
        }
        for (Category item : byId.values()) {
            if (item.getParent() != null && item.getParent().getCategoryId() != null) {
                AdminCategoryResponse parent = responseById.get(item.getParent().getCategoryId());
                if (parent != null) {
                    parent.getChildren().add(responseById.get(item.getCategoryId()));
                }
            }
        }
        return responseById.get(category.getCategoryId());
    }

    private AdminCategoryResponse toAdminResponseShallow(Category category) {
        return AdminCategoryResponse.builder()
                .categoryId(category.getCategoryId())
                .categoryName(category.getCategoryName())
                .urlImage(category.getUrlImage())
                .categoryPath(category.getCategoryPath())
                .tryOnType(category.getTryOnType())
                .level(category.getLevel())
                .parentId(
                        category.getParent() == null
                                ? null
                                : category.getParent().getCategoryId())
                .build();
    }

    private String normalizeTryOnType(String tryOnType) {
        if (tryOnType == null || tryOnType.isBlank()) {
            return null;
        }

        String normalized = tryOnType.trim().toLowerCase(Locale.ROOT);
        if (!normalized.equals("upper") && !normalized.equals("lower")) {
            throw new AppException(ErrorCode.UNSUPPORTED_CATEGORY);
        }

        return normalized;
    }
}
