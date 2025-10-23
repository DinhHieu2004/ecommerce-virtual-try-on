package com.xps.profile.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;

import com.xps.profile.dto.request.ProfileCreationRequest;
import com.xps.profile.dto.request.UpdateProfileRequest;
import com.xps.profile.dto.response.UserProfileResponse;
import com.xps.profile.entity.UserProfile;

@Mapper(componentModel = "spring")
public interface UserProfileMapper {
    UserProfile toUserProfile(ProfileCreationRequest request);

    UserProfileResponse toUserProfileResponse(UserProfile entity);

    void update(@MappingTarget UserProfile entity, UpdateProfileRequest request);
}
