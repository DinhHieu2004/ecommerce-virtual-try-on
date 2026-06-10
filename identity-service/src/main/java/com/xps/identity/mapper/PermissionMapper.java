package com.xps.identity.mapper;

import org.mapstruct.Mapper;

import com.xps.identity.dto.request.PermissionRequest;
import com.xps.identity.dto.response.PermissionResponse;
import com.xps.identity.entity.Permission;

@Mapper(componentModel = "spring")
public interface PermissionMapper {
    Permission toPermission(PermissionRequest request);

    PermissionResponse toPermissionResponse(Permission permission);
}
