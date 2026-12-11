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

    @Query("MATCH (u:user_profile {userId: $userId})-[:HAS_ADDRESS]->(a:address) " + "SET a.isDefault = false")
    void resetAllDefaultAddresses(String userId);

    @Query("MATCH (u1:user_profile {userId: $followerId}) " + "MATCH (u2:user_profile {userId: $followedId}) "
            + "MERGE (u1)-[:FOLLOWS]->(u2)")
    void follow(String followerId, String followedId);

    @Query("MATCH (u1:user_profile {userId: $followerId})-[r:FOLLOWS]->(u2:user_profile {userId: $followedId}) "
            + "DELETE r")
    void unfollow(String followerId, String followedId);

    @Query("MATCH (u:user_profile {userId: $userId})-[:FOLLOWS]->(followed:user_profile) " + "RETURN followed")
    List<UserProfile> findFollowing(String userId);

    @Query("MATCH (follower:user_profile)-[:FOLLOWS]->(u:user_profile {userId: $userId}) " + "RETURN follower")
    List<UserProfile> findFollowers(String userId);

    @Query("RETURN EXISTS((:user_profile {userId: $followerId})-[:FOLLOWS]->(:user_profile {userId: $followedId}))")
    boolean isFollowing(String followerId, String followedId);

    @Query("MATCH (u:user_profile {userId: $userId}) DETACH DELETE u")
    void deleteByUserId(String userId);
}
