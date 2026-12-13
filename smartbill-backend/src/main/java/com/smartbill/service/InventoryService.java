package com.smartbill.service;

import com.smartbill.dto.StockAdjustmentRequest;
import com.smartbill.exception.BadRequestException;
import com.smartbill.exception.ResourceNotFoundException;
import com.smartbill.model.InventoryMovement;
import com.smartbill.model.Product;
import com.smartbill.repository.InventoryMovementRepository;
import com.smartbill.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InventoryService {

    private final ProductRepository productRepository;
    private final InventoryMovementRepository movementRepository;

    public InventoryService(ProductRepository productRepository,
                            InventoryMovementRepository movementRepository) {
        this.productRepository = productRepository;
        this.movementRepository = movementRepository;
    }

    public List<Product> getAllInventory() {
        return productRepository.findAll();
    }

    public List<Product> getLowStockInventory() {
        return productRepository.findLowStockProducts();
    }

    public List<InventoryMovement> getAllMovements() {
        return movementRepository.findByOrderByCreatedAtDesc();
    }

    public List<InventoryMovement> getMovementsByProductId(String productId) {
        return movementRepository.findByProductIdOrderByCreatedAtDesc(productId);
    }

    @Transactional
    public Product recordStockAdjustment(StockAdjustmentRequest request, String createdBy) {
        Product product = productRepository.findByProductId(request.getProductId())
                .orElseGet(() -> productRepository.findById(request.getProductId())
                        .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + request.getProductId())));

        int currentStock = product.getStock();
        int adjustment = request.getQuantity();
        int newStock = currentStock + adjustment;

        if (newStock < 0) {
            throw new BadRequestException("Cannot adjust stock below 0. Current: " + currentStock + ", Adjustment: " + adjustment);
        }

        product.setStock(newStock);
        product.setUpdatedAt(LocalDateTime.now());
        Product updatedProduct = productRepository.save(product);

        String movementType = request.getMovementType() != null ? request.getMovementType() : (adjustment >= 0 ? "RESTOCK" : "ADJUSTMENT");
        String note = request.getNotes() != null && !request.getNotes().isBlank()
                ? request.getNotes()
                : (adjustment >= 0 ? "Stock replenishment (Restock)" : "Inventory manual adjustment");

        InventoryMovement movement = new InventoryMovement(
                product.getProductId(),
                product.getName(),
                movementType,
                adjustment,
                currentStock,
                newStock,
                null,
                note,
                createdBy != null ? createdBy : "System"
        );
        movementRepository.save(movement);

        return updatedProduct;
    }
}
