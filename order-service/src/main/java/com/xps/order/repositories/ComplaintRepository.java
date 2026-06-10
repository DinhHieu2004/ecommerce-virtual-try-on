package com.xps.order.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.order.entity.Complaint;
import com.xps.order.entity.ComplaintStatus;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, String> {
    List<Complaint> findByRequesterIdOrderByCreatedAtDesc(String requesterId);

    List<Complaint> findAllByOrderByCreatedAtDesc();

    List<Complaint> findByStatusOrderByCreatedAtDesc(ComplaintStatus status);

    Optional<Complaint> findByComplaintIdAndRequesterId(String complaintId, String requesterId);
}
