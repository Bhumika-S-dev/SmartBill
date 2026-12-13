package com.smartbill.dto;

import java.math.BigDecimal;

public class PaymentMethodBreakdownDto {

    private String paymentMethod;
    private long count;
    private BigDecimal totalAmount;

    public PaymentMethodBreakdownDto() {
    }

    public PaymentMethodBreakdownDto(String paymentMethod, long count, BigDecimal totalAmount) {
        this.paymentMethod = paymentMethod;
        this.count = count;
        this.totalAmount = totalAmount;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public long getCount() {
        return count;
    }

    public void setCount(long count) {
        this.count = count;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }
}
