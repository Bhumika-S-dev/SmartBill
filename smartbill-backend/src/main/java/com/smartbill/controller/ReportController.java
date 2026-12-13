package com.smartbill.controller;

import com.smartbill.dto.*;
import com.smartbill.service.ReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<DashboardSummaryDto>> getDashboardSummary() {
        return ResponseEntity.ok(ApiResponse.success("Dashboard metrics fetched", reportService.getDashboardSummary()));
    }

    @GetMapping("/daily")
    public ResponseEntity<ApiResponse<List<DailySalesDto>>> getDailySales(
            @RequestParam(required = false, defaultValue = "7") int days,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(ApiResponse.success("Daily sales report", reportService.getDailySales(days, startDate, endDate)));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CategorySalesDto>>> getCategorySales() {
        return ResponseEntity.ok(ApiResponse.success("Category sales report", reportService.getCategorySales()));
    }

    @GetMapping("/payment-methods")
    public ResponseEntity<ApiResponse<List<PaymentMethodBreakdownDto>>> getPaymentMethodBreakdown() {
        return ResponseEntity.ok(ApiResponse.success("Payment method breakdown", reportService.getPaymentMethodBreakdown()));
    }

    @GetMapping("/top-products")
    public ResponseEntity<ApiResponse<List<TopProductDto>>> getTopProducts(
            @RequestParam(required = false, defaultValue = "5") int limit) {
        return ResponseEntity.ok(ApiResponse.success("Top selling products", reportService.getTopSellingProducts(limit)));
    }

    @GetMapping("/profit")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ProfitSummaryDto>> getEstimatedGrossProfit() {
        return ResponseEntity.ok(ApiResponse.success("Estimated gross profit metrics", reportService.getEstimatedGrossProfit()));
    }
}
