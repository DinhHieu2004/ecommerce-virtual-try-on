package com.xps.search.service;

import java.text.Normalizer;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Component;

@Component
public class ProductFacetResolver {
    public Set<String> resolveFacetFields(String keyword, String category) {
        String normalized = normalize(keyword + " " + category);
        Set<String> facets = new LinkedHashSet<>();

        if (containsAny(normalized, "giay", "sneaker", "shoe", "dep")) {
            facets.add("brand");
            facets.add("size");
            facets.add("color");
        }

        if (containsAny(normalized, "ao", "shirt", "tshirt", "hoodie", "quan", "pant")) {
            facets.add("brand");
            facets.add("size");
            facets.add("material");
        }

        if (containsAny(normalized, "laptop", "notebook", "computer", "may tinh")) {
            facets.add("brand");
            facets.add("ram");
            facets.add("cpu");
        }

        if (containsAny(normalized, "phone", "smartphone", "dien thoai", "mobile")) {
            facets.add("brand");
            facets.add("ram");
            facets.add("rom");
            facets.add("color");
        }

        return facets;
    }

    private boolean containsAny(String text, String... keywords) {
        if (text == null || text.isBlank() || keywords == null) {
            return false;
        }
        for (String keyword : keywords) {
            if (keyword != null && !keyword.isBlank() && text.contains(normalize(keyword))) {
                return true;
            }
        }
        return false;
    }

    private String normalize(String value) {
        if (value == null) {
            return "";
        }

        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^\\p{L}\\p{Nd}]+", " ")
                .trim();
        return normalized.replaceAll("\\s+", " ");
    }
}
