package com.xps.product.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

import org.junit.jupiter.api.Test;

import com.xps.product.configuration.VirtualTryOnProperties;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;

class VirtualTryOnServiceTest {

    private final VirtualTryOnService service = new VirtualTryOnService(null, new VirtualTryOnProperties());

    @Test
    void resolveBodyTypeShouldMapUpperBodyCategories() throws Exception {
        assertEquals("upper_body", invokeResolveBodyType("Women Shirt"));
        assertEquals("upper_body", invokeResolveBodyType("Ao thun"));
        assertEquals("upper_body", invokeResolveBodyType("Crop top"));
    }

    @Test
    void resolveBodyTypeShouldMapLowerBodyCategories() throws Exception {
        assertEquals("lower_body", invokeResolveBodyType("Jeans"));
        assertEquals("lower_body", invokeResolveBodyType("Quan tay"));
        assertEquals("lower_body", invokeResolveBodyType("Skirt"));
    }

    @Test
    void resolveBodyTypeShouldRejectUnsupportedCategories() throws Exception {
        InvocationTargetException exception =
                assertThrows(InvocationTargetException.class, () -> invokeResolveBodyType("Accessories"));
        AppException appException = (AppException) exception.getCause();
        assertEquals(ErrorCode.UNSUPPORTED_CATEGORY, appException.getErrorCode());
    }

    private String invokeResolveBodyType(String categoryName) throws Exception {
        Method method = VirtualTryOnService.class.getDeclaredMethod("resolveBodyType", String.class);
        method.setAccessible(true);
        try {
            return (String) method.invoke(service, categoryName);
        } catch (InvocationTargetException exception) {
            throw exception;
        }
    }
}
