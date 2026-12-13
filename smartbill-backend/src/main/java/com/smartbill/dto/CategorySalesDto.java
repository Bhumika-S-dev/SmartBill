package com.smartbill.dto;

import java.math.BigDecimal;

public class CategorySalesDto {

    private String categoryName;
    private BigDecimal totalAmount = BigDecimal.ZERO;
    private long totalQuantity = 0;

    public CategorySalesDto() {
    }

    public CategorySalesDto(String categoryName, BigDecimal totalAmount, long totalQuantity) {
        this.categoryName = categoryName;
        this.totalAmount = totalAmount;
        this.totalQuantity = totalQuantity;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public void setCategoryName(String categoryName) {
        this.categoryName = categoryName;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public long getTotalQuantity() {
        return totalQuantity;
    }

    public void setTotalQuantity(long totalQuantity) {
        this.totalQuantity = totalQuantity;
    }
}
