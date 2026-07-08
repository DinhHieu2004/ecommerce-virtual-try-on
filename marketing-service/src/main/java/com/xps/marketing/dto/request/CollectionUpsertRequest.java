package com.xps.marketing.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import com.xps.marketing.entity.CollectionPlacement;
import com.xps.marketing.entity.CollectionStatus;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CollectionUpsertRequest {
    @NotBlank
    String title;

    String subtitle;
    String description;
    String imageUrl;
    String targetUrl;

    @NotNull
    CollectionPlacement placement;

    CollectionStatus status;
    Integer sortOrder;
    String shopId;
}
