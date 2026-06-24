package com.xps.order.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.order.entity.Complaint;
import com.xps.order.entity.ReturnRequest;
import com.xps.order.kafka.dto.PaymentRefundCompletedEvent;
import com.xps.order.repositories.ComplaintRepository;
import com.xps.order.repositories.ReturnRequestRepository;
import com.xps.order.services.ComplaintService;
import com.xps.order.services.OrderService;
import com.xps.order.services.ReturnRequestService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class PaymentRefundCompletedConsumer {

    private final OrderService orderService;
    private final ReturnRequestService returnRequestService;
    private final ComplaintService complaintService;
    private final ReturnRequestRepository returnRequestRepository;
    private final ComplaintRepository complaintRepository;

    @KafkaListener(
            topics = "${app.kafka.topic.payment-refund-completed}",
            groupId = "${app.kafka.consumer.workflow-group}")
    public void handleRefundCompleted(PaymentRefundCompletedEvent event) {
        orderService.markOrderRefunded(event.orderId(), event.completedAt());

        if ("RETURN_REQUEST".equalsIgnoreCase(event.issueType())) {
            ReturnRequest request =
                    returnRequestRepository.findById(event.issueId()).orElse(null);
            if (request != null) {
                returnRequestService.markRefundCompleted(request.getReturnRequestId(), event.completedAt());
            }
        } else if ("COMPLAINT".equalsIgnoreCase(event.issueType())) {
            Complaint complaint = complaintRepository.findById(event.issueId()).orElse(null);
            if (complaint != null) {
                complaintService.markRefundCompleted(complaint.getComplaintId(), event.completedAt());
            }
        }
    }
}
