package com.smartbill.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class StockAdjustmentRequest {

    @NotBlank(message = "Product ID is mandatory")
    private String productId;

    @NotNull(message = "Quantity adjustment is mandatory")
    private Integer quantity; // positive or negative

    private String movementType = "RESTOCK"; // RESTOCK, ADJUSTMENT, RETURN
    private String notes;

    public StockAdjustmentRequest() {
    }

    public StockAdjustmentRequest(String productId, Integer quantity, String movementType, String notes) {
        this.productId = productId;
        this.quantity = quantity;
        this.movementType = movementType;
        this.notes = notes;
    }

    public String getProductId() {
        return productId;
    }

    public void setProductId(String productId) {
        this.productId = productId;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public String getMovementType() {
        return movementType;
    }

    public void setMovementType(String movementType) {
        this.movementType = movementType;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
