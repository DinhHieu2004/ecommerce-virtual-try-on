package com.xps.notification.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.xps.notification.entity.HomeContentBlock;
import com.xps.notification.entity.NotificationMessageStatus;

@Repository
public interface HomeContentBlockRepository extends MongoRepository<HomeContentBlock, String> {
    List<HomeContentBlock> findAllByOrderBySortOrderAscCreatedAtDesc();

    List<HomeContentBlock> findByStatusOrderBySortOrderAscCreatedAtDesc(NotificationMessageStatus status);
}
