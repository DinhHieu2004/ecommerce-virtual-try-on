package com.xps.profile.mapper;

import com.xps.profile.dto.request.AddressRequest;
import com.xps.profile.dto.response.AddressResponse;
import com.xps.profile.entity.Address;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")

public interface AddressMapper {
    AddressResponse toAddressResponse(AddressRequest address);
    AddressResponse addresstoAddressResponse(Address address);
}
