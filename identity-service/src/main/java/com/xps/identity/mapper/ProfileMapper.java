package com.xps.identity.mapper;

import org.mapstruct.Mapper;

import com.xps.identity.dto.request.ProfileCreationRequest;
import com.xps.identity.dto.request.UserCreationRequest;

@Mapper(componentModel = "spring")
public interface ProfileMapper {
    ProfileCreationRequest toProfileCreationRequest(UserCreationRequest request);
}
