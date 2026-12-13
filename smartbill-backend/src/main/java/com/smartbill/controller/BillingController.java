package com.smartbill.controller;

import com.smartbill.dto.ApiResponse;
import com.smartbill.dto.BillRequest;
import com.smartbill.model.Bill;
import com.smartbill.security.UserPrincipal;
import com.smartbill.service.BillingService;
import com.smartbill.service.PdfInvoiceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/bills")
public class BillingController {

    private final BillingService billingService;
    private final PdfInvoiceService pdfInvoiceService;

    public BillingController(BillingService billingService, PdfInvoiceService pdfInvoiceService) {
        this.billingService = billingService;
        this.pdfInvoiceService = pdfInvoiceService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Bill>> createBill(
            @Valid @RequestBody BillRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        String createdBy = principal != null ? principal.getName() : "Cashier";
        Bill bill = billingService.generateBill(request, createdBy);
        return ResponseEntity.ok(ApiResponse.success("Bill generated successfully", bill));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Bill>>> getAllBills(@RequestParam(required = false) String search) {
        List<Bill> bills = billingService.searchBills(search);
        return ResponseEntity.ok(ApiResponse.success("Bills fetched", bills));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Bill>> getBillById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success("Bill fetched", billingService.getBillById(id)));
    }

    @GetMapping("/invoice/{invoiceNumber}")
    public ResponseEntity<ApiResponse<Bill>> getBillByInvoiceNumber(@PathVariable String invoiceNumber) {
        return ResponseEntity.ok(ApiResponse.success("Invoice fetched", billingService.getBillByInvoiceNumber(invoiceNumber)));
    }

    @GetMapping("/invoice/{invoiceNumber}/pdf")
    public ResponseEntity<byte[]> downloadInvoicePdf(@PathVariable String invoiceNumber) throws IOException {
        Bill bill = billingService.getBillByInvoiceNumber(invoiceNumber);
        byte[] pdfBytes = pdfInvoiceService.generateInvoicePdf(bill);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("inline", "Invoice-" + bill.getInvoiceNumber() + ".pdf");
        headers.setContentLength(pdfBytes.length);

        return ResponseEntity.ok().headers(headers).body(pdfBytes);
    }
}
