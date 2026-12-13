package com.smartbill.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class BillRequest {

    private String customerId;
    private String customerName = "Walk-in Customer";
    private String customerPhone;

    @NotEmpty(message = "Shopping cart cannot be empty")
    @Valid
    private List<BillItemRequest> items = new ArrayList<>();

    @DecimalMin(value = "0.0", inclusive = true, message = "Bill discount cannot be negative")
    @DecimalMax(value = "100.0", inclusive = true, message = "Bill discount cannot exceed 100%")
    private BigDecimal overallDiscountPercent = BigDecimal.ZERO;

    private boolean interState = false;

    @NotBlank(message = "Payment method is mandatory (CASH, UPI, or CARD)")
    private String paymentMethod = "CASH";

    private BigDecimal amountReceived;
    private String paymentReference;
    private String idempotencyKey;

    public BillRequest() {
    }

    public String getCustomerId() {
        return customerId;
    }

    public void setCustomerId(String customerId) {
        this.customerId = customerId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerPhone() {
        return customerPhone;
    }

    public void setCustomerPhone(String customerPhone) {
        this.customerPhone = customerPhone;
    }

    public List<BillItemRequest> getItems() {
        return items;
    }

    public void setItems(List<BillItemRequest> items) {
        this.items = items;
    }

    public BigDecimal getOverallDiscountPercent() {
        return overallDiscountPercent;
    }

    public void setOverallDiscountPercent(BigDecimal overallDiscountPercent) {
        this.overallDiscountPercent = overallDiscountPercent;
    }

    public boolean isInterState() {
        return interState;
    }

    public void setInterState(boolean interState) {
        this.interState = interState;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public BigDecimal getAmountReceived() {
        return amountReceived;
    }

    public void setAmountReceived(BigDecimal amountReceived) {
        this.amountReceived = amountReceived;
    }

    public String getPaymentReference() {
        return paymentReference;
    }

    public void setPaymentReference(String paymentReference) {
        this.paymentReference = paymentReference;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public void setIdempotencyKey(String idempotencyKey) {
        this.idempotencyKey = idempotencyKey;
    }
}
