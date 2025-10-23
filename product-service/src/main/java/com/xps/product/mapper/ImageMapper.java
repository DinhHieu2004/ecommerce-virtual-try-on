package com.xps.product.mapper;

import com.xps.product.Entity.Image;
import com.xps.product.dto.response.ImageResponse;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ImageMapper {

    ImageResponse imageToImageResponse(Image image);


}
