package com.xps.notification.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.xps.notification.entity.NotificationMessage;
import com.xps.notification.entity.NotificationMessageStatus;

@Repository
public interface NotificationMessageRepository extends MongoRepository<NotificationMessage, String> {
    List<NotificationMessage> findAllByOrderByCreatedAtDesc();

    List<NotificationMessage> findByStatusOrderByCreatedAtDesc(NotificationMessageStatus status);
}
