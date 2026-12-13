package com.smartbill.controller;

import com.smartbill.dto.ApiResponse;
import com.smartbill.dto.StockAdjustmentRequest;
import com.smartbill.model.InventoryMovement;
import com.smartbill.model.Product;
import com.smartbill.security.UserPrincipal;
import com.smartbill.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Product>>> getAllInventory() {
        return ResponseEntity.ok(ApiResponse.success("Inventory fetched", inventoryService.getAllInventory()));
    }

    @GetMapping("/low-stock")
    public ResponseEntity<ApiResponse<List<Product>>> getLowStock() {
        return ResponseEntity.ok(ApiResponse.success("Low stock items", inventoryService.getLowStockInventory()));
    }

    @PostMapping("/stock-in")
    public ResponseEntity<ApiResponse<Product>> recordStockAdjustment(
            @Valid @RequestBody StockAdjustmentRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        String createdBy = principal != null ? principal.getName() : "Staff";
        Product updated = inventoryService.recordStockAdjustment(request, createdBy);
        return ResponseEntity.ok(ApiResponse.success("Stock updated successfully", updated));
    }

    @GetMapping("/movements")
    public ResponseEntity<ApiResponse<List<InventoryMovement>>> getMovements() {
        return ResponseEntity.ok(ApiResponse.success("Movements fetched", inventoryService.getAllMovements()));
    }

    @GetMapping("/movements/product/{productId}")
    public ResponseEntity<ApiResponse<List<InventoryMovement>>> getMovementsByProduct(@PathVariable String productId) {
        return ResponseEntity.ok(ApiResponse.success("Product movements fetched", inventoryService.getMovementsByProductId(productId)));
    }
}
