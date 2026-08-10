package com.xps.search.service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.xps.search.client.ProductClient;
import com.xps.search.dto.document.ProductDocument;
import com.xps.search.dto.productapi.ProductDisplayResponse;
import com.xps.search.dto.productapi.ProductResponse;
import com.xps.search.dto.response.ReindexResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class SearchReindexService {
    private static final int REINDEX_PAGE_SIZE = 200;

    private final ProductClient productClient;
    private final SearchIndexService searchIndexService;

    public ReindexResponse reindexAll() {
        return synchronizeAll(true);
    }

    @Scheduled(cron = "${app.search.reconcile-cron:0 0 2 * * *}")
    public void reconcileAll() {
        try {
            ReindexResponse response = synchronizeAll(false);
            log.info(
                    "Search reconciliation completed: products={}, shops={}",
                    response.getProductsIndexed(),
                    response.getShopsIndexed());
        } catch (RuntimeException exception) {
            log.error("Search reconciliation failed and will retry on the next schedule", exception);
        }
    }

    private ReindexResponse synchronizeAll(boolean clearFirst) {
        if (clearFirst) {
            searchIndexService.clearIndexes();
        }

        long productsIndexed = 0;
        Set<String> shopIds = new LinkedHashSet<>();

        int page = 1;
        while (true) {
            var response = productClient.getProducts(page, REINDEX_PAGE_SIZE);
            if (response == null
                    || response.getResult() == null
                    || response.getResult().getData() == null) {
                break;
            }

            List<ProductDisplayResponse> items = response.getResult().getData();
            if (items.isEmpty()) {
                break;
            }

            for (ProductDisplayResponse item : items) {
                if (item == null
                        || item.getProductId() == null
                        || item.getProductId().isBlank()) {
                    continue;
                }

                ProductResponse product = fetchProduct(item.getProductId());
                if (product == null) {
                    continue;
                }

                ProductDocument document = searchIndexService.buildProductDocument(product);
                searchIndexService.upsertProductDocument(document);
                productsIndexed++;

                if (product.getShopId() != null && !product.getShopId().isBlank()) {
                    shopIds.add(product.getShopId());
                }
            }

            if (page >= response.getResult().getTotalPages()) {
                break;
            }
            page++;
        }

        for (String shopId : shopIds) {
            searchIndexService.rebuildShopProfile(shopId);
        }

        return ReindexResponse.builder()
                .productsIndexed(productsIndexed)
                .shopsIndexed(shopIds.size())
                .build();
    }

    private ProductResponse fetchProduct(String productId) {
        try {
            var response = productClient.getProductById(productId);
            if (response != null && response.getResult() != null) {
                return response.getResult();
            }
        } catch (Exception ex) {
            log.warn("Failed to fetch product {} during reindex", productId, ex);
        }
        return null;
    }
}
