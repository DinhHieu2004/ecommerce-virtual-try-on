package com.xps.order.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;

@Repository
public interface OrderRepository extends JpaRepository<Order, String> {

    @Query(
            "select distinct o from Order o join o.items i where o.userId = :userId and i.productId = :productId and o.status = :status")
    List<Order> findByUserIdAndProductIdAndStatus(
            @Param("userId") String userId, @Param("productId") String productId, @Param("status") OrderStatus status);

    boolean findByUserId(String userId);

    @Query("select distinct o from Order o left join fetch o.items where o.userId = :userId order by o.createdAt desc")
    List<Order> findAllByUserIdWithItemsOrderByCreatedAtDesc(@Param("userId") String userId);

    @Query(
            "select distinct o from Order o left join fetch o.items where o.userId = :userId and o.status = :status order by o.createdAt desc")
    List<Order> findAllByUserIdAndStatusWithItemsOrderByCreatedAtDesc(
            @Param("userId") String userId, @Param("status") OrderStatus status);

    @Query("select distinct o from Order o left join fetch o.items where o.orderId = :orderId and o.userId = :userId")
    Optional<Order> findByOrderIdAndUserIdWithItems(@Param("orderId") String orderId, @Param("userId") String userId);
}
