package com.smartbill.dto;

import java.math.BigDecimal;

public class DailySalesDto {

    private String date; // YYYY-MM-DD
    private BigDecimal amount = BigDecimal.ZERO;
    private long billCount = 0;

    public DailySalesDto() {
    }

    public DailySalesDto(String date, BigDecimal amount, long billCount) {
        this.date = date;
        this.amount = amount;
        this.billCount = billCount;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public long getBillCount() {
        return billCount;
    }

    public void setBillCount(long billCount) {
        this.billCount = billCount;
    }
}
