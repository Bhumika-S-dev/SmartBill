package com.smartbill.repository;

import com.smartbill.model.InventoryMovement;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InventoryMovementRepository extends MongoRepository<InventoryMovement, String> {

    List<InventoryMovement> findByOrderByCreatedAtDesc();

    List<InventoryMovement> findByProductIdOrderByCreatedAtDesc(String productId);
}
