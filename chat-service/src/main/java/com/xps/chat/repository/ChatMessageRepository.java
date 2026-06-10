package com.xps.chat.repository;

import java.time.Instant;
import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import com.xps.chat.entity.ChatMessage;

@Repository
public interface ChatMessageRepository extends MongoRepository<ChatMessage, String> {
    List<ChatMessage> findAllByConversationIdOrderByCreatedDateDesc(String conversationId);

    @Query(value = "{ 'conversationId': ?0, 'createdDate': { $gt: ?1 }, 'sender.userId': { $ne: ?2 } }", count = true)
    long countByConversationIdAndCreatedDateAfterAndSenderUserIdNot(
            String conversationId, Instant createdDate, String senderUserId);
}
