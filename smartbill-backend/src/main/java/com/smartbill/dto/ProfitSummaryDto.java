package com.smartbill.dto;

import java.math.BigDecimal;
import java.util.List;

public class ProfitSummaryDto {

    private BigDecimal grossProfitToday = BigDecimal.ZERO;
    private BigDecimal grossProfitMonth = BigDecimal.ZERO;
    private BigDecimal netRevenueToday = BigDecimal.ZERO;
    private BigDecimal cogsToday = BigDecimal.ZERO; // Cost of Goods Sold
    private BigDecimal netRevenueMonth = BigDecimal.ZERO;
    private BigDecimal cogsMonth = BigDecimal.ZERO;
    private BigDecimal overallProfitMarginPercent = BigDecimal.ZERO;

    private List<TopProductDto> productMargins;

    public ProfitSummaryDto() {
    }

    public BigDecimal getGrossProfitToday() {
        return grossProfitToday;
    }

    public void setGrossProfitToday(BigDecimal grossProfitToday) {
        this.grossProfitToday = grossProfitToday;
    }

    public BigDecimal getGrossProfitMonth() {
        return grossProfitMonth;
    }

    public void setGrossProfitMonth(BigDecimal grossProfitMonth) {
        this.grossProfitMonth = grossProfitMonth;
    }

    public BigDecimal getNetRevenueToday() {
        return netRevenueToday;
    }

    public void setNetRevenueToday(BigDecimal netRevenueToday) {
        this.netRevenueToday = netRevenueToday;
    }

    public BigDecimal getCogsToday() {
        return cogsToday;
    }

    public void setCogsToday(BigDecimal cogsToday) {
        this.cogsToday = cogsToday;
    }

    public BigDecimal getNetRevenueMonth() {
        return netRevenueMonth;
    }

    public void setNetRevenueMonth(BigDecimal netRevenueMonth) {
        this.netRevenueMonth = netRevenueMonth;
    }

    public BigDecimal getCogsMonth() {
        return cogsMonth;
    }

    public void setCogsMonth(BigDecimal cogsMonth) {
        this.cogsMonth = cogsMonth;
    }

    public BigDecimal getOverallProfitMarginPercent() {
        return overallProfitMarginPercent;
    }

    public void setOverallProfitMarginPercent(BigDecimal overallProfitMarginPercent) {
        this.overallProfitMarginPercent = overallProfitMarginPercent;
    }

    public List<TopProductDto> getProductMargins() {
        return productMargins;
    }

    public void setProductMargins(List<TopProductDto> productMargins) {
        this.productMargins = productMargins;
    }
}
