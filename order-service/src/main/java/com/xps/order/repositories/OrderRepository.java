package com.xps.order.repositories;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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

    @Query(
            "select distinct o from Order o left join fetch o.items where o.userId = :userId and o.checkoutKey = :checkoutKey order by o.createdAt")
    List<Order> findAllByUserIdAndCheckoutKeyWithItems(
            @Param("userId") String userId, @Param("checkoutKey") String checkoutKey);

    @Query(
            """
	select o.orderId
	from Order o
	join o.items i
	where i.shopId = :shopId
	and o.sellerArchived = false
	group by o.orderId, o.createdAt
	""")
    Page<String> findOrderIdsByShopId(@Param("shopId") String shopId, Pageable pageable);

    @Query(
            """
	select o.orderId
	from Order o
	join o.items i
	where i.shopId = :shopId
	and o.status = :status
	and o.sellerArchived = false
	group by o.orderId, o.createdAt
	""")
    Page<String> findOrderIdsByShopIdAndStatus(
            @Param("shopId") String shopId, @Param("status") OrderStatus status, Pageable pageable);

    @Query(
            """
	select o.orderId
	from Order o
	join o.items i
	where i.shopId = :shopId
	and o.createdAt >= :from and o.createdAt < :to
	and o.sellerArchived = false
	group by o.orderId, o.createdAt
	order by o.createdAt asc
	""")
    List<String> findOrderIdsByShopIdAndCreatedAtBetween(
            @Param("shopId") String shopId, @Param("from") Instant from, @Param("to") Instant to);

    @Query(
            "select distinct o from Order o join fetch o.items i where o.orderId = :orderId and i.shopId = :shopId and o.sellerArchived = false")
    Optional<Order> findByOrderIdAndShopIdWithItems(@Param("orderId") String orderId, @Param("shopId") String shopId);

    @Query(
            "select distinct o from Order o left join fetch o.items where o.orderId in :orderIds order by o.createdAt desc")
    List<Order> findAllByOrderIdInWithItems(@Param("orderIds") List<String> orderIds);

    @Query("select distinct o from Order o left join fetch o.items where o.orderId = :orderId")
    Optional<Order> findByOrderIdWithItems(@Param("orderId") String orderId);

    @Query(
            """
	select distinct o from Order o
	left join fetch o.items
	where o.createdAt >= :from and o.createdAt < :to
	order by o.createdAt asc
	""")
    List<Order> findAllWithItemsByCreatedAtBetween(@Param("from") Instant from, @Param("to") Instant to);

    Page<Order> findAll(Pageable pageable);

    Page<Order> findByStatus(OrderStatus status, Pageable pageable);

    long countByRefundCompletedTrue();

    @Query(
            "select coalesce(sum(o.totalPrice), 0) from Order o where o.status = com.xps.order.entity.OrderStatus.COMPLETED")
    java.math.BigDecimal sumRevenueFromCompletedOrders();
}
