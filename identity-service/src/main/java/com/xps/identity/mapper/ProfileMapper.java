package com.xps.identity.mapper;

import com.xps.identity.dto.request.ProfileCreationRequest;
import com.xps.identity.dto.request.UserCreationRequest;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ProfileMapper {
    ProfileCreationRequest toProfileCreationRequest(UserCreationRequest request);
}
