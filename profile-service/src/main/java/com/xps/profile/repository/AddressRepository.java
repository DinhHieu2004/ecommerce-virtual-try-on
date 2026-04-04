package com.xps.profile.repository;

import com.xps.profile.entity.Address;
import org.springframework.data.neo4j.repository.Neo4jRepository;
import org.springframework.data.neo4j.repository.query.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AddressRepository extends Neo4jRepository<Address, String> {

    @Query("MATCH (u:user_profile {userId: $userId})-[:HAS_ADDRESS]->(a:address) " +
            "RETURN a " +
            "ORDER BY a.isDefault DESC")
    List<Address> findAllByUserId(String userId);
}