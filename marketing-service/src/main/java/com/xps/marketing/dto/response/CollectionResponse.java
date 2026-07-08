package com.xps.marketing.dto.response;

import java.time.Instant;
import java.util.List;

import com.xps.marketing.entity.CollectionOwnerType;
import com.xps.marketing.entity.CollectionPlacement;
import com.xps.marketing.entity.CollectionStatus;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CollectionResponse {
    String collectionId;
    CollectionOwnerType ownerType;
    String ownerId;
    String title;
    String subtitle;
    String description;
    String imageUrl;
    String targetUrl;
    CollectionPlacement placement;
    CollectionStatus status;
    Integer sortOrder;
    String createdBy;
    Instant createdAt;
    Instant updatedAt;
    List<CollectionItemResponse> items;
}
