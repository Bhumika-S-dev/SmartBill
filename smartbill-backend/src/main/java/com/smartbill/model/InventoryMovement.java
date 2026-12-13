package com.smartbill.model;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "inventory_movements")
public class InventoryMovement {

    @Id
    private String id;

    @Indexed
    private String productId;
    private String productName;

    private String movementType; // SALE, RESTOCK, ADJUSTMENT, RETURN

    private int quantity; // positive or negative
    private int previousStock;
    private int newStock;

    private String referenceInvoice; // null if manual stock-in
    private String notes;

    private String createdBy;

    @CreatedDate
    @Indexed
    private LocalDateTime createdAt;

    public InventoryMovement() {
    }

    public InventoryMovement(String productId, String productName, String movementType,
                             int quantity, int previousStock, int newStock,
                             String referenceInvoice, String notes, String createdBy) {
        this.productId = productId;
        this.productName = productName;
        this.movementType = movementType;
        this.quantity = quantity;
        this.previousStock = previousStock;
        this.newStock = newStock;
        this.referenceInvoice = referenceInvoice;
        this.notes = notes;
        this.createdBy = createdBy;
        this.createdAt = LocalDateTime.now();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getProductId() {
        return productId;
    }

    public void setProductId(String productId) {
        this.productId = productId;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public String getMovementType() {
        return movementType;
    }

    public void setMovementType(String movementType) {
        this.movementType = movementType;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public int getPreviousStock() {
        return previousStock;
    }

    public void setPreviousStock(int previousStock) {
        this.previousStock = previousStock;
    }

    public int getNewStock() {
        return newStock;
    }

    public void setNewStock(int newStock) {
        this.newStock = newStock;
    }

    public String getReferenceInvoice() {
        return referenceInvoice;
    }

    public void setReferenceInvoice(String referenceInvoice) {
        this.referenceInvoice = referenceInvoice;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
