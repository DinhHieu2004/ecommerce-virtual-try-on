package com.xps.identity.mapper;

import com.xps.identity.dto.request.RoleRequest;
import com.xps.identity.dto.response.RoleResponse;
import com.xps.identity.entity.Role;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface RoleMapper {
    @Mapping(target = "permissions", ignore = true)
    Role toRole(RoleRequest request);

    RoleResponse toRoleResponse(Role role);
}
