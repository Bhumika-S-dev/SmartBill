package com.smartbill.controller;

import com.smartbill.dto.ApiResponse;
import com.smartbill.dto.CustomerRequest;
import com.smartbill.model.Bill;
import com.smartbill.model.Customer;
import com.smartbill.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Customer>>> getAllCustomers(@RequestParam(required = false) String search) {
        List<Customer> customers = customerService.searchCustomers(search);
        return ResponseEntity.ok(ApiResponse.success("Customers fetched", customers));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Customer>> getCustomerById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success("Customer fetched", customerService.getCustomerById(id)));
    }

    @GetMapping("/{id}/bills")
    public ResponseEntity<ApiResponse<List<Bill>>> getCustomerBills(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success("Customer purchase history fetched", customerService.getCustomerBills(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Customer>> createCustomer(@Valid @RequestBody CustomerRequest request) {
        Customer customer = customerService.createCustomer(request);
        return ResponseEntity.ok(ApiResponse.success("Customer registered successfully", customer));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Customer>> updateCustomer(@PathVariable String id,
                                                                @Valid @RequestBody CustomerRequest request) {
        Customer customer = customerService.updateCustomer(id, request);
        return ResponseEntity.ok(ApiResponse.success("Customer updated successfully", customer));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteCustomer(@PathVariable String id) {
        customerService.deleteCustomer(id);
        return ResponseEntity.ok(ApiResponse.success("Customer deleted successfully"));
    }
}
