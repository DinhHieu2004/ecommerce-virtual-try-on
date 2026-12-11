package com.xps.profile.service;

import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.xps.profile.dto.response.UserProfileResponse;
import com.xps.profile.exception.AppException;
import com.xps.profile.exception.ErrorCode;
import com.xps.profile.kafka.dto.FollowEvent;
import com.xps.profile.kafka.producer.FollowProducer;
import com.xps.profile.mapper.UserProfileMapper;
import com.xps.profile.repository.UserProfileRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class FollowService {
    UserProfileRepository userProfileRepository;
    UserProfileMapper userProfileMapper;
    FollowProducer followProducer;

    public void follow(String followedId) {
        String followerId =
                SecurityContextHolder.getContext().getAuthentication().getName();

        if (followerId.equals(followedId)) {
            throw new AppException(ErrorCode.CANNOT_FOLLOW_SELF);
        }

        userProfileRepository.follow(followerId, followedId);
        log.info("User {} followed user {}", followerId, followedId);

        sendFollowEvent(followerId, followedId, "FOLLOW");
    }

    public void unfollow(String followedId) {
        String followerId =
                SecurityContextHolder.getContext().getAuthentication().getName();

        userProfileRepository.unfollow(followerId, followedId);
        log.info("User {} unfollowed user {}", followerId, followedId);

        sendFollowEvent(followerId, followedId, "UNFOLLOW");
    }

    public List<UserProfileResponse> getFollowing() {
        String userId = SecurityContextHolder.getContext().getAuthentication().getName();
        return userProfileRepository.findFollowing(userId).stream()
                .map(userProfileMapper::toUserProfileResponse)
                .toList();
    }

    public List<UserProfileResponse> getFollowers() {
        String userId = SecurityContextHolder.getContext().getAuthentication().getName();
        return userProfileRepository.findFollowers(userId).stream()
                .map(userProfileMapper::toUserProfileResponse)
                .toList();
    }

    public boolean isFollowing(String followedId) {
        String followerId =
                SecurityContextHolder.getContext().getAuthentication().getName();
        return userProfileRepository.isFollowing(followerId, followedId);
    }

    private void sendFollowEvent(String followerId, String followedId, String action) {
        try {
            followProducer.sendFollowEvent(FollowEvent.builder()
                    .followerId(followerId)
                    .followedId(followedId)
                    .action(action)
                    .build());
        } catch (Exception exception) {
            log.warn("Cannot publish follow event {} -> {} ({})", followerId, followedId, action, exception);
        }
    }
}
