package com.xps.order.repositories;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.xps.order.dto.responses.TopSellingProductResponse;
import com.xps.order.entity.OrderItem;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, String> {
    @Query(
            """
			select new com.xps.order.dto.responses.TopSellingProductResponse(
				i.productId,
				i.productName,
				i.productImage,
				sum(i.quantity),
				sum(i.finalPrice)
			)
			from OrderItem i
			join i.order o
			where o.status = com.xps.order.entity.OrderStatus.COMPLETED
			group by i.productId, i.productName, i.productImage
			order by coalesce(sum(i.quantity), 0) desc
			""")
    List<TopSellingProductResponse> findTopSellingProducts(Pageable pageable);
}
