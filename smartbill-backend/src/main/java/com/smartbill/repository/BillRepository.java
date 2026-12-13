package com.smartbill.repository;

import com.smartbill.model.Bill;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BillRepository extends MongoRepository<Bill, String> {

    Optional<Bill> findByInvoiceNumber(String invoiceNumber);

    Optional<Bill> findByIdempotencyKey(String idempotencyKey);

    boolean existsByInvoiceNumber(String invoiceNumber);

    @Query(value = "{ 'items.productId': ?0 }", exists = true)
    boolean existsByItemsProductId(String productId);

    List<Bill> findByOrderByCreatedAtDesc();

    List<Bill> findByCustomerIdOrderByCreatedAtDesc(String customerId);

    List<Bill> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime start, LocalDateTime end);

    @Query("{ '$or': [ { 'invoiceNumber': { '$regex': ?0, '$options': 'i' } }, { 'customerName': { '$regex': ?0, '$options': 'i' } }, { 'customerPhone': { '$regex': ?0, '$options': 'i' } } ] }")
    List<Bill> searchBills(String keyword);

    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);
}
