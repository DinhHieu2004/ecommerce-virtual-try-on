package com.xps.identity.mapper;

import com.xps.identity.dto.request.PermissionRequest;
import com.xps.identity.dto.response.PermissionResponse;
import com.xps.identity.entity.Permission;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface PermissionMapper {
    Permission toPermission(PermissionRequest request);

    PermissionResponse toPermissionResponse(Permission permission);
}
