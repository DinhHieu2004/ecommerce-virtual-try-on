package com.xps.profile.service;

import java.util.List;
import java.util.UUID;

import jakarta.transaction.Transactional;

import org.springframework.data.neo4j.core.Neo4jClient;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.xps.profile.dto.request.AddressRequest;
import com.xps.profile.dto.response.AddressResponse;
import com.xps.profile.entity.Address;
import com.xps.profile.mapper.AddressMapper;
import com.xps.profile.repository.AddressRepository;
import com.xps.profile.repository.UserProfileRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class AddressService {
    UserProfileRepository userProfileRepository;
    Neo4jClient neo4jClient;
    AddressMapper addressMapper;
    AddressRepository addressRepository;

    @Transactional
    public AddressResponse addAddress(AddressRequest address) {
        String addressId = UUID.randomUUID().toString();
        address.setId(addressId);

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = authentication.getName();

        if (address.isDefault()) {
            userProfileRepository.resetAllDefaultAddresses(userId);
        }

        neo4jClient
                .query("MATCH (u:user_profile {userId: $userId}) " + "CREATE (u)-[:HAS_ADDRESS]->(a:address { "
                        + "  id: $id, "
                        + "  receiverName: $receiverName, "
                        + "  phone: $phone, "
                        + "  detail: $detail, "
                        + "  ward: $ward, "
                        + "  district: $district, "
                        + "  city: $city, "
                        + "  isDefault: $isDefault "
                        + "}) RETURN a")
                .bind(userId)
                .to("userId")
                .bind(address.getId())
                .to("id")
                .bind(address.getReceiverName())
                .to("receiverName")
                .bind(address.getPhone())
                .to("phone")
                .bind(address.getDetail())
                .to("detail")
                .bind(address.getWard())
                .to("ward")
                .bind(address.getDistrict())
                .to("district")
                .bind(address.getCity())
                .to("city")
                .bind(address.isDefault())
                .to("isDefault")
                .run();
        AddressResponse addressResponse = addressMapper.toAddressResponse(address);
        addressResponse.setUserId(userId);
        return addressResponse;
    }

    public List<AddressResponse> getMyAddresses() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = authentication.getName();

        log.info("Fetching addresses for user: {}", userId);

        List<Address> addresses = addressRepository.findAllByUserId(userId);

        return addresses.stream()
                .map(address -> {
                    AddressResponse response = addressMapper.addresstoAddressResponse(address);
                    response.setUserId(userId);
                    return response;
                })
                .toList();
    }
}
