package com.smartbill.dto;

import com.smartbill.model.Bill;
import com.smartbill.model.Product;

import java.math.BigDecimal;
import java.util.List;

public class DashboardSummaryDto {

    private BigDecimal todaySales = BigDecimal.ZERO;
    private BigDecimal weeklySales = BigDecimal.ZERO;
    private BigDecimal monthlySales = BigDecimal.ZERO;

    private long totalBills;
    private long totalProducts;
    private long totalCustomers;
    private long lowStockCount;

    private BigDecimal estimatedGrossProfit = BigDecimal.ZERO;

    private List<Bill> recentBills;
    private List<Product> lowStockProducts;

    public DashboardSummaryDto() {
    }

    public BigDecimal getTodaySales() {
        return todaySales;
    }

    public void setTodaySales(BigDecimal todaySales) {
        this.todaySales = todaySales;
    }

    public BigDecimal getWeeklySales() {
        return weeklySales;
    }

    public void setWeeklySales(BigDecimal weeklySales) {
        this.weeklySales = weeklySales;
    }

    public BigDecimal getMonthlySales() {
        return monthlySales;
    }

    public void setMonthlySales(BigDecimal monthlySales) {
        this.monthlySales = monthlySales;
    }

    public long getTotalBills() {
        return totalBills;
    }

    public void setTotalBills(long totalBills) {
        this.totalBills = totalBills;
    }

    public long getTotalProducts() {
        return totalProducts;
    }

    public void setTotalProducts(long totalProducts) {
        this.totalProducts = totalProducts;
    }

    public long getTotalCustomers() {
        return totalCustomers;
    }

    public void setTotalCustomers(long totalCustomers) {
        this.totalCustomers = totalCustomers;
    }

    public long getLowStockCount() {
        return lowStockCount;
    }

    public void setLowStockCount(long lowStockCount) {
        this.lowStockCount = lowStockCount;
    }

    public BigDecimal getEstimatedGrossProfit() {
        return estimatedGrossProfit;
    }

    public void setEstimatedGrossProfit(BigDecimal estimatedGrossProfit) {
        this.estimatedGrossProfit = estimatedGrossProfit;
    }

    public List<Bill> getRecentBills() {
        return recentBills;
    }

    public void setRecentBills(List<Bill> recentBills) {
        this.recentBills = recentBills;
    }

    public List<Product> getLowStockProducts() {
        return lowStockProducts;
    }

    public void setLowStockProducts(List<Product> lowStockProducts) {
        this.lowStockProducts = lowStockProducts;
    }
}
