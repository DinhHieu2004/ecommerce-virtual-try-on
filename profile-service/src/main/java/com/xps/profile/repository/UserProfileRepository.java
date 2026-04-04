package com.xps.profile.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.neo4j.repository.Neo4jRepository;
import org.springframework.data.neo4j.repository.query.Query;
import org.springframework.stereotype.Repository;

import com.xps.profile.entity.UserProfile;

@Repository
public interface UserProfileRepository extends Neo4jRepository<UserProfile, String> {
    Optional<UserProfile> findByUserId(String userId);

    List<UserProfile> findAllByUsernameLike(String username);

    @Query("MATCH (u:user_profile {userId: $userId})-[:HAS_ADDRESS]->(a:address) " +
            "SET a.isDefault = false")
    void resetAllDefaultAddresses(String userId);
}
