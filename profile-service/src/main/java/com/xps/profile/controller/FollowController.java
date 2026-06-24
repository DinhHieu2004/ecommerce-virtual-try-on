package com.xps.profile.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.xps.profile.dto.ApiResponse;
import com.xps.profile.dto.response.UserProfileResponse;
import com.xps.profile.service.FollowService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/follow")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class FollowController {
    FollowService followService;

    @PostMapping("/{followedId}")
    public ApiResponse<Void> follow(@PathVariable String followedId) {
        followService.follow(followedId);
        return ApiResponse.<Void>builder().message("Followed successfully").build();
    }

    @DeleteMapping("/{followedId}")
    public ApiResponse<Void> unfollow(@PathVariable String followedId) {
        followService.unfollow(followedId);
        return ApiResponse.<Void>builder().message("Unfollowed successfully").build();
    }

    @GetMapping("/following")
    public ApiResponse<List<UserProfileResponse>> getFollowing() {
        return ApiResponse.<List<UserProfileResponse>>builder()
                .result(followService.getFollowing())
                .build();
    }

    @GetMapping("/followers")
    public ApiResponse<List<UserProfileResponse>> getFollowers() {
        return ApiResponse.<List<UserProfileResponse>>builder()
                .result(followService.getFollowers())
                .build();
    }

    @GetMapping("/is-following/{followedId}")
    public ApiResponse<Boolean> isFollowing(@PathVariable String followedId) {
        return ApiResponse.<Boolean>builder()
                .result(followService.isFollowing(followedId))
                .build();
    }
}
