package com.xps.notification.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.xps.notification.entity.Banner;
import com.xps.notification.entity.NotificationMessageStatus;

@Repository
public interface BannerRepository extends MongoRepository<Banner, String> {
    List<Banner> findAllByOrderByCreatedAtDesc();

    List<Banner> findByStatusOrderByCreatedAtDesc(NotificationMessageStatus status);
}
