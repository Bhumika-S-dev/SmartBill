package com.smartbill.service;

import com.smartbill.dto.BillItemRequest;
import com.smartbill.dto.BillRequest;
import com.smartbill.exception.BadRequestException;
import com.smartbill.exception.InsufficientStockException;
import com.smartbill.exception.ResourceNotFoundException;
import com.smartbill.model.*;
import com.smartbill.repository.*;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.*;

@Service
public class BillingService {

    private final BillRepository billRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final InventoryMovementRepository movementRepository;
    private final SettingsRepository settingsRepository;
    private final MongoTemplate mongoTemplate;

    public BillingService(BillRepository billRepository,
                          ProductRepository productRepository,
                          CustomerRepository customerRepository,
                          InventoryMovementRepository movementRepository,
                          SettingsRepository settingsRepository,
                          MongoTemplate mongoTemplate) {
        this.billRepository = billRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.movementRepository = movementRepository;
        this.settingsRepository = settingsRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public List<Bill> getAllBills() {
        return billRepository.findByOrderByCreatedAtDesc();
    }

    public Bill getBillById(String id) {
        return billRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found with id: " + id));
    }

    public Bill getBillByInvoiceNumber(String invoiceNumber) {
        return billRepository.findByInvoiceNumber(invoiceNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found: " + invoiceNumber));
    }

    public List<Bill> searchBills(String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return billRepository.findByOrderByCreatedAtDesc();
        }
        return billRepository.searchBills(keyword.trim());
    }

    /**
     * Generates a finalized invoice with:
     * - Idempotency protection against duplicate bill submissions
     * - Aggregated quantity stock checks (preventing split-line over-selling)
     * - Independent server-side price, discount, and GST calculation
     * - Atomic per-product stock decrement with rollback compensation on standalone MongoDB
     */
    public synchronized Bill generateBill(BillRequest request, String createdBy) {
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new BadRequestException("Cannot create bill: shopping cart is empty");
        }

        // 0. Idempotency check to prevent duplicate billing & stock deductions
        String idempotencyKey = request.getIdempotencyKey();
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            Optional<Bill> existing = billRepository.findByIdempotencyKey(idempotencyKey.trim());
            if (existing.isPresent()) {
                return existing.get();
            }
        }

        Settings settings = settingsRepository.findAll().stream().findFirst().orElseGet(Settings::new);

        // 1. Validate customer
        Customer customer = null;
        if (request.getCustomerId() != null && !request.getCustomerId().isBlank()) {
            customer = customerRepository.findByCustomerId(request.getCustomerId())
                    .orElseGet(() -> customerRepository.findById(request.getCustomerId()).orElse(null));
        }

        String customerName = request.getCustomerName() != null && !request.getCustomerName().isBlank()
                ? request.getCustomerName().trim()
                : (customer != null ? customer.getName() : "Walk-in Customer");

        String customerPhone = request.getCustomerPhone() != null && !request.getCustomerPhone().isBlank()
                ? request.getCustomerPhone().trim()
                : (customer != null ? customer.getPhone() : "");

        // 2. Validate products, aggregate total requested quantities per product, & calculate line totals
        Map<String, Integer> totalQtyByProductId = new LinkedHashMap<>();
        Map<String, Product> productByCode = new HashMap<>();

        List<BillItem> processedItems = new ArrayList<>();
        BigDecimal computedSubtotal = BigDecimal.ZERO;
        BigDecimal computedTaxableTotal = BigDecimal.ZERO;
        BigDecimal computedGstTotal = BigDecimal.ZERO;

        for (BillItemRequest itemReq : request.getItems()) {
            if (itemReq.getQuantity() <= 0) {
                throw new BadRequestException("Quantity must be greater than zero");
            }

            Product product = productRepository.findByProductId(itemReq.getProductId())
                    .orElseGet(() -> productRepository.findById(itemReq.getProductId())
                            .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + itemReq.getProductId())));

            if (!product.isActive()) {
                throw new BadRequestException("Product '" + product.getName() + "' is inactive or discontinued");
            }

            int accumulatedQty = totalQtyByProductId.getOrDefault(product.getProductId(), 0) + itemReq.getQuantity();
            if (product.getStock() < accumulatedQty) {
                throw new InsufficientStockException("Insufficient stock for '" + product.getName() +
                        "'. Requested: " + accumulatedQty + ", Available: " + product.getStock());
            }
            totalQtyByProductId.put(product.getProductId(), accumulatedQty);
            productByCode.put(product.getProductId(), product);

            BigDecimal unitPrice = product.getSellingPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal purchasePrice = product.getPurchasePrice() != null
                    ? product.getPurchasePrice().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal qty = BigDecimal.valueOf(itemReq.getQuantity());

            BigDecimal itemRawTotal = unitPrice.multiply(qty).setScale(2, RoundingMode.HALF_UP);

            BigDecimal itemDiscountPct = itemReq.getDiscountPercent() != null ? itemReq.getDiscountPercent() : BigDecimal.ZERO;
            if (itemDiscountPct.compareTo(BigDecimal.ZERO) < 0 || itemDiscountPct.compareTo(BigDecimal.valueOf(100)) > 0) {
                throw new BadRequestException("Item discount must be between 0% and 100%");
            }

            BigDecimal itemDiscountAmt = itemRawTotal.multiply(itemDiscountPct)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

            BigDecimal itemTaxable = itemRawTotal.subtract(itemDiscountAmt).setScale(2, RoundingMode.HALF_UP);

            BigDecimal gstRate = product.getGstRate().setScale(2, RoundingMode.HALF_UP);
            BigDecimal itemGstAmt = itemTaxable.multiply(gstRate)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

            BigDecimal lineTotal = itemTaxable.add(itemGstAmt).setScale(2, RoundingMode.HALF_UP);

            BillItem billItem = new BillItem(
                    product.getProductId(),
                    product.getName(),
                    product.getBrand(),
                    itemReq.getQuantity(),
                    unitPrice,
                    purchasePrice,
                    itemDiscountPct,
                    gstRate,
                    itemTaxable,
                    itemGstAmt,
                    lineTotal
            );

            processedItems.add(billItem);

            computedSubtotal = computedSubtotal.add(itemRawTotal);
            computedTaxableTotal = computedTaxableTotal.add(itemTaxable);
            computedGstTotal = computedGstTotal.add(itemGstAmt);
        }

        // Apply overall bill discount if any
        BigDecimal overallDiscountPct = request.getOverallDiscountPercent() != null
                ? request.getOverallDiscountPercent()
                : BigDecimal.ZERO;
        if (overallDiscountPct.compareTo(BigDecimal.ZERO) < 0 || overallDiscountPct.compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new BadRequestException("Overall bill discount must be between 0% and 100%");
        }

        BigDecimal overallDiscountAmt = BigDecimal.ZERO;
        if (overallDiscountPct.compareTo(BigDecimal.ZERO) > 0) {
            overallDiscountAmt = computedTaxableTotal.multiply(overallDiscountPct)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            computedTaxableTotal = computedTaxableTotal.subtract(overallDiscountAmt).setScale(2, RoundingMode.HALF_UP);
            computedGstTotal = computedGstTotal.subtract(
                    computedGstTotal.multiply(overallDiscountPct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP)
            );
        }

        BigDecimal grandTotal = computedTaxableTotal.add(computedGstTotal).setScale(2, RoundingMode.HALF_UP);

        // 3. Tax breakdown: Intra-state (CGST + SGST) vs Inter-state (IGST)
        boolean isInterState = request.isInterState();
        BigDecimal cgst = BigDecimal.ZERO;
        BigDecimal sgst = BigDecimal.ZERO;
        BigDecimal igst = BigDecimal.ZERO;

        if (isInterState) {
            igst = computedGstTotal;
        } else {
            cgst = computedGstTotal.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
            sgst = computedGstTotal.subtract(cgst);
        }

        // 4. Validate payment method & amount
        String paymentMethod = request.getPaymentMethod() != null ? request.getPaymentMethod().trim().toUpperCase() : "CASH";
        if (!List.of("CASH", "UPI", "CARD").contains(paymentMethod)) {
            throw new BadRequestException("Unsupported payment method: " + paymentMethod);
        }

        BigDecimal amountReceived = request.getAmountReceived();
        BigDecimal changeAmount = BigDecimal.ZERO;

        if ("CASH".equals(paymentMethod)) {
            if (amountReceived == null || amountReceived.compareTo(grandTotal) < 0) {
                throw new BadRequestException("Insufficient payment received. Required: ₹" + grandTotal
                        + ", Received: ₹" + (amountReceived != null ? amountReceived : BigDecimal.ZERO));
            }
            changeAmount = amountReceived.subtract(grandTotal).setScale(2, RoundingMode.HALF_UP);
        } else {
            amountReceived = grandTotal;
            changeAmount = BigDecimal.ZERO;
        }

        // 5. Generate unique invoice number
        String prefix = settings.getInvoicePrefix() != null && !settings.getInvoicePrefix().isBlank()
                ? settings.getInvoicePrefix().trim().toUpperCase()
                : "INV";
        int currentYear = Year.now().getValue();
        long billCount = billRepository.count();
        String invoiceNumber = String.format("%s-%d-%04d", prefix, currentYear, billCount + 1);

        while (billRepository.existsByInvoiceNumber(invoiceNumber)) {
            billCount++;
            invoiceNumber = String.format("%s-%d-%04d", prefix, currentYear, billCount + 1);
        }

        // 6. Atomically reserve/deduct stock for all products (compensating rollback on any failure)
        List<Map.Entry<String, Integer>> deductedStocks = new ArrayList<>();
        List<InventoryMovement> pendingMovements = new ArrayList<>();
        try {
            for (Map.Entry<String, Integer> entry : totalQtyByProductId.entrySet()) {
                String pid = entry.getKey();
                int qtyToDeduct = entry.getValue();

                Query query = new Query(Criteria.where("productId").is(pid)
                        .and("active").is(true)
                        .and("stock").gte(qtyToDeduct));
                Update update = new Update()
                        .inc("stock", -qtyToDeduct)
                        .set("updatedAt", LocalDateTime.now());

                // Return the document BEFORE modification to record exact previousStock
                Product beforeUpdate = mongoTemplate.findAndModify(
                        query, update, FindAndModifyOptions.options().returnNew(false), Product.class);

                if (beforeUpdate == null) {
                    Product p = productByCode.get(pid);
                    throw new InsufficientStockException("Insufficient stock for '" + (p != null ? p.getName() : pid) + "'");
                }

                deductedStocks.add(Map.entry(pid, qtyToDeduct));
                int oldStock = beforeUpdate.getStock();
                int newStock = oldStock - qtyToDeduct;

                pendingMovements.add(new InventoryMovement(
                        pid,
                        beforeUpdate.getName(),
                        "SALE",
                        -qtyToDeduct,
                        oldStock,
                        newStock,
                        invoiceNumber,
                        "Retail sale via Invoice " + invoiceNumber,
                        createdBy != null ? createdBy : "System"
                ));
            }

            // 7. Build and save the Bill document
            Bill bill = new Bill();
            bill.setInvoiceNumber(invoiceNumber);
            bill.setCustomerId(customer != null ? customer.getCustomerId() : null);
            bill.setCustomerName(customerName);
            bill.setCustomerPhone(customerPhone);
            bill.setItems(processedItems);
            bill.setSubtotal(computedSubtotal);
            bill.setDiscountAmount(overallDiscountAmt);
            bill.setTaxableAmount(computedTaxableTotal);
            bill.setInterState(isInterState);
            bill.setCgst(cgst);
            bill.setSgst(sgst);
            bill.setIgst(igst);
            bill.setGrandTotal(grandTotal);
            bill.setPaymentMethod(paymentMethod);
            bill.setAmountReceived(amountReceived);
            bill.setChangeAmount(changeAmount);
            bill.setPaymentStatus("PAID");
            bill.setPaymentReference(request.getPaymentReference());
            bill.setIdempotencyKey(idempotencyKey != null && !idempotencyKey.isBlank() ? idempotencyKey.trim() : null);
            bill.setCreatedBy(createdBy != null ? createdBy : "System");
            bill.setCreatedAt(LocalDateTime.now());

            Bill savedBill = billRepository.save(bill);

            // 8. Save inventory audit movements
            movementRepository.saveAll(pendingMovements);

            // 9. Update customer's total purchase metric
            if (customer != null) {
                customer.setTotalPurchases(customer.getTotalPurchases().add(grandTotal));
                customerRepository.save(customer);
            }

            return savedBill;
        } catch (RuntimeException ex) {
            // Compensation rollback: restore any already-deducted stock so no partial sale occurs
            for (Map.Entry<String, Integer> entry : deductedStocks) {
                Query rollbackQuery = new Query(Criteria.where("productId").is(entry.getKey()));
                Update rollbackUpdate = new Update().inc("stock", entry.getValue());
                mongoTemplate.updateFirst(rollbackQuery, rollbackUpdate, Product.class);
            }
            throw ex;
        }
    }
}
