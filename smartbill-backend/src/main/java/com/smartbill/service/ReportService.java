package com.smartbill.service;

import com.smartbill.dto.*;
import com.smartbill.model.Bill;
import com.smartbill.model.BillItem;
import com.smartbill.model.Product;
import com.smartbill.repository.BillRepository;
import com.smartbill.repository.CustomerRepository;
import com.smartbill.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private final BillRepository billRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;

    public ReportService(BillRepository billRepository,
                         ProductRepository productRepository,
                         CustomerRepository customerRepository) {
        this.billRepository = billRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
    }

    public DashboardSummaryDto getDashboardSummary() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfToday = now.with(LocalTime.MIN);
        LocalDateTime endOfToday = now.with(LocalTime.MAX);
        LocalDateTime startOfWeek = now.minusDays(7).with(LocalTime.MIN);
        LocalDateTime startOfMonth = now.withDayOfMonth(1).with(LocalTime.MIN);

        List<Bill> allBills = billRepository.findByOrderByCreatedAtDesc();

        BigDecimal todaySales = allBills.stream()
                .filter(b -> b.getCreatedAt() != null && !b.getCreatedAt().isBefore(startOfToday) && !b.getCreatedAt().isAfter(endOfToday))
                .map(Bill::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal weeklySales = allBills.stream()
                .filter(b -> b.getCreatedAt() != null && !b.getCreatedAt().isBefore(startOfWeek))
                .map(Bill::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal monthlySales = allBills.stream()
                .filter(b -> b.getCreatedAt() != null && !b.getCreatedAt().isBefore(startOfMonth))
                .map(Bill::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalGrossProfit = BigDecimal.ZERO;
        for (Bill bill : allBills) {
            for (BillItem item : bill.getItems()) {
                BigDecimal revenueExclGst = item.getTaxableAmount() != null ? item.getTaxableAmount() : BigDecimal.ZERO;
                BigDecimal purchasePrice = item.getPurchasePrice() != null ? item.getPurchasePrice() : BigDecimal.ZERO;
                BigDecimal cogs = purchasePrice.multiply(BigDecimal.valueOf(item.getQuantity()));
                totalGrossProfit = totalGrossProfit.add(revenueExclGst.subtract(cogs));
            }
        }

        List<Product> lowStockProducts = productRepository.findLowStockProducts();

        DashboardSummaryDto summary = new DashboardSummaryDto();
        summary.setTodaySales(todaySales);
        summary.setWeeklySales(weeklySales);
        summary.setMonthlySales(monthlySales);
        summary.setTotalBills(allBills.size());
        summary.setTotalProducts(productRepository.countByActiveTrue());
        summary.setTotalCustomers(customerRepository.count());
        summary.setLowStockCount(lowStockProducts.size());
        summary.setEstimatedGrossProfit(totalGrossProfit.setScale(2, RoundingMode.HALF_UP));
        summary.setRecentBills(allBills.stream().limit(6).collect(Collectors.toList()));
        summary.setLowStockProducts(lowStockProducts.stream().limit(6).collect(Collectors.toList()));

        return summary;
    }

    public List<DailySalesDto> getDailySales(int days, LocalDate customStart, LocalDate customEnd) {
        LocalDate endDate = customEnd != null ? customEnd : LocalDate.now();
        LocalDate startDate = customStart != null ? customStart : endDate.minusDays(Math.max(1, days) - 1L);
        if (startDate.isAfter(endDate)) {
            LocalDate tmp = startDate;
            startDate = endDate;
            endDate = tmp;
        }

        long spanDays = ChronoUnit.DAYS.between(startDate, endDate) + 1;
        if (spanDays > 366) {
            startDate = endDate.minusDays(365);
            spanDays = 366;
        }

        LocalDateTime startDateTime = startDate.atStartOfDay();
        LocalDateTime endDateTime = endDate.atTime(LocalTime.MAX);

        List<Bill> bills = billRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(startDateTime, endDateTime);

        Map<String, List<Bill>> groupedByDate = bills.stream()
                .filter(b -> b.getCreatedAt() != null)
                .collect(Collectors.groupingBy(b -> b.getCreatedAt().toLocalDate().format(DateTimeFormatter.ISO_LOCAL_DATE)));

        List<DailySalesDto> result = new ArrayList<>();
        for (int i = 0; i < spanDays; i++) {
            LocalDate date = startDate.plusDays(i);
            String dateStr = date.format(DateTimeFormatter.ISO_LOCAL_DATE);
            List<Bill> dayBills = groupedByDate.getOrDefault(dateStr, Collections.emptyList());

            BigDecimal sum = dayBills.stream().map(Bill::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
            result.add(new DailySalesDto(dateStr, sum.setScale(2, RoundingMode.HALF_UP), dayBills.size()));
        }

        return result;
    }

    public List<CategorySalesDto> getCategorySales() {
        List<Bill> bills = billRepository.findAll();
        Map<String, BigDecimal> categoryRevenue = new HashMap<>();
        Map<String, Long> categoryQuantities = new HashMap<>();

        Map<String, Product> productMap = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getProductId, p -> p, (a, b) -> a));

        for (Bill bill : bills) {
            for (BillItem item : bill.getItems()) {
                Product p = productMap.get(item.getProductId());
                String catName = p != null && p.getCategoryName() != null ? p.getCategoryName() : "General";

                categoryRevenue.put(catName, categoryRevenue.getOrDefault(catName, BigDecimal.ZERO).add(item.getLineTotal()));
                categoryQuantities.put(catName, categoryQuantities.getOrDefault(catName, 0L) + item.getQuantity());
            }
        }

        List<CategorySalesDto> list = new ArrayList<>();
        categoryRevenue.forEach((name, amount) ->
                list.add(new CategorySalesDto(name, amount.setScale(2, RoundingMode.HALF_UP), categoryQuantities.getOrDefault(name, 0L)))
        );

        list.sort((a, b) -> b.getTotalAmount().compareTo(a.getTotalAmount()));
        return list;
    }

    public List<PaymentMethodBreakdownDto> getPaymentMethodBreakdown() {
        List<Bill> bills = billRepository.findAll();
        Map<String, BigDecimal> totals = new LinkedHashMap<>();
        Map<String, Long> counts = new LinkedHashMap<>();

        for (String method : List.of("CASH", "UPI", "CARD")) {
            totals.put(method, BigDecimal.ZERO);
            counts.put(method, 0L);
        }

        for (Bill bill : bills) {
            String method = bill.getPaymentMethod() != null ? bill.getPaymentMethod().toUpperCase() : "CASH";
            totals.put(method, totals.getOrDefault(method, BigDecimal.ZERO).add(bill.getGrandTotal()));
            counts.put(method, counts.getOrDefault(method, 0L) + 1L);
        }

        return totals.entrySet().stream()
                .map(e -> new PaymentMethodBreakdownDto(
                        e.getKey(),
                        counts.getOrDefault(e.getKey(), 0L),
                        e.getValue().setScale(2, RoundingMode.HALF_UP)))
                .collect(Collectors.toList());
    }

    public List<TopProductDto> getTopSellingProducts(int limit) {
        List<Bill> bills = billRepository.findAll();
        Map<String, TopProductDto> stats = new HashMap<>();

        for (Bill bill : bills) {
            for (BillItem item : bill.getItems()) {
                String pid = item.getProductId();
                TopProductDto dto = stats.computeIfAbsent(pid, k -> new TopProductDto(
                        pid, item.getProductName(), 0, BigDecimal.ZERO, BigDecimal.ZERO
                ));

                dto.setQuantitySold(dto.getQuantitySold() + item.getQuantity());
                dto.setRevenue(dto.getRevenue().add(item.getLineTotal()));

                BigDecimal purchasePrice = item.getPurchasePrice() != null ? item.getPurchasePrice() : BigDecimal.ZERO;
                BigDecimal taxable = item.getTaxableAmount() != null ? item.getTaxableAmount() : BigDecimal.ZERO;
                BigDecimal cogs = purchasePrice.multiply(BigDecimal.valueOf(item.getQuantity()));
                dto.setProfit(dto.getProfit().add(taxable.subtract(cogs)));
            }
        }

        return stats.values().stream()
                .sorted((a, b) -> Integer.compare(b.getQuantitySold(), a.getQuantitySold()))
                .limit(limit)
                .collect(Collectors.toList());
    }

    public ProfitSummaryDto getEstimatedGrossProfit() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfToday = now.with(LocalTime.MIN);
        LocalDateTime startOfMonth = now.withDayOfMonth(1).with(LocalTime.MIN);

        List<Bill> allBills = billRepository.findAll();

        BigDecimal netRevenueToday = BigDecimal.ZERO;
        BigDecimal cogsToday = BigDecimal.ZERO;

        BigDecimal netRevenueMonth = BigDecimal.ZERO;
        BigDecimal cogsMonth = BigDecimal.ZERO;

        Map<String, TopProductDto> productProfitMap = new HashMap<>();

        for (Bill bill : allBills) {
            boolean isToday = bill.getCreatedAt() != null && !bill.getCreatedAt().isBefore(startOfToday);
            boolean isThisMonth = bill.getCreatedAt() != null && !bill.getCreatedAt().isBefore(startOfMonth);

            for (BillItem item : bill.getItems()) {
                BigDecimal itemTaxableRevenue = item.getTaxableAmount() != null ? item.getTaxableAmount() : BigDecimal.ZERO;
                BigDecimal purchasePrice = item.getPurchasePrice() != null ? item.getPurchasePrice() : BigDecimal.ZERO;
                BigDecimal itemCogs = purchasePrice.multiply(BigDecimal.valueOf(item.getQuantity()));

                if (isToday) {
                    netRevenueToday = netRevenueToday.add(itemTaxableRevenue);
                    cogsToday = cogsToday.add(itemCogs);
                }

                if (isThisMonth) {
                    netRevenueMonth = netRevenueMonth.add(itemTaxableRevenue);
                    cogsMonth = cogsMonth.add(itemCogs);
                }

                TopProductDto dto = productProfitMap.computeIfAbsent(item.getProductId(), k ->
                        new TopProductDto(item.getProductId(), item.getProductName(), 0, BigDecimal.ZERO, BigDecimal.ZERO)
                );
                dto.setQuantitySold(dto.getQuantitySold() + item.getQuantity());
                dto.setRevenue(dto.getRevenue().add(itemTaxableRevenue));
                dto.setProfit(dto.getProfit().add(itemTaxableRevenue.subtract(itemCogs)));
            }
        }

        BigDecimal grossProfitToday = netRevenueToday.subtract(cogsToday).setScale(2, RoundingMode.HALF_UP);
        BigDecimal grossProfitMonth = netRevenueMonth.subtract(cogsMonth).setScale(2, RoundingMode.HALF_UP);

        BigDecimal marginPercent = BigDecimal.ZERO;
        if (netRevenueMonth.compareTo(BigDecimal.ZERO) > 0) {
            marginPercent = grossProfitMonth.multiply(BigDecimal.valueOf(100))
                    .divide(netRevenueMonth, 2, RoundingMode.HALF_UP);
        }

        List<TopProductDto> productMargins = productProfitMap.values().stream()
                .sorted((a, b) -> b.getProfit().compareTo(a.getProfit()))
                .limit(10)
                .collect(Collectors.toList());

        ProfitSummaryDto summary = new ProfitSummaryDto();
        summary.setNetRevenueToday(netRevenueToday.setScale(2, RoundingMode.HALF_UP));
        summary.setCogsToday(cogsToday.setScale(2, RoundingMode.HALF_UP));
        summary.setGrossProfitToday(grossProfitToday);

        summary.setNetRevenueMonth(netRevenueMonth.setScale(2, RoundingMode.HALF_UP));
        summary.setCogsMonth(cogsMonth.setScale(2, RoundingMode.HALF_UP));
        summary.setGrossProfitMonth(grossProfitMonth);
        summary.setOverallProfitMarginPercent(marginPercent);
        summary.setProductMargins(productMargins);

        return summary;
    }
}
