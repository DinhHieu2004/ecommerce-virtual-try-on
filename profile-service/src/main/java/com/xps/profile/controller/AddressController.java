package com.xps.profile.controller;

import com.xps.profile.dto.ApiResponse;
import com.xps.profile.dto.request.AddressRequest;
import com.xps.profile.dto.response.AddressResponse;
import com.xps.profile.service.AddressService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AddressController {
    AddressService addressService;

    @GetMapping("/users/myAddress")
    ApiResponse<List<AddressResponse>> getMyAddress(){
        return ApiResponse.<List<AddressResponse>>builder()
                .result(addressService.getMyAddresses())
                .build();
    }
    @PostMapping("/users/addAddress")
    ApiResponse<AddressResponse> createAddress(@RequestBody AddressRequest request){
        return ApiResponse.<AddressResponse>builder()
                .result(addressService.addAddress(request))
                .build();
    }
}
