package com.xps.notification.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.xps.notification.entity.NotificationDelivery;

public interface NotificationDeliveryRepository extends MongoRepository<NotificationDelivery, String> {}
