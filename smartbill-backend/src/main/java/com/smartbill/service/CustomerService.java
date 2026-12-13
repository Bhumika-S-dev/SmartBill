package com.smartbill.service;

import com.smartbill.dto.CustomerRequest;
import com.smartbill.exception.BadRequestException;
import com.smartbill.exception.ResourceNotFoundException;
import com.smartbill.model.Bill;
import com.smartbill.model.Customer;
import com.smartbill.repository.BillRepository;
import com.smartbill.repository.CustomerRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final BillRepository billRepository;

    public CustomerService(CustomerRepository customerRepository, BillRepository billRepository) {
        this.customerRepository = customerRepository;
        this.billRepository = billRepository;
    }

    public List<Customer> getAllCustomers() {
        return customerRepository.findAll();
    }

    public Customer getCustomerById(String id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + id));
    }

    public List<Bill> getCustomerBills(String id) {
        Customer customer = customerRepository.findByCustomerId(id)
                .orElseGet(() -> getCustomerById(id));
        return billRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getCustomerId());
    }

    public List<Customer> searchCustomers(String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return customerRepository.findAll();
        }
        return customerRepository.searchCustomers(keyword.trim());
    }

    public Customer createCustomer(CustomerRequest request) {
        String phone = request.getPhone().trim();
        if (customerRepository.existsByPhone(phone)) {
            throw new BadRequestException("Customer with phone number " + phone + " already exists");
        }

        String cusId = request.getCustomerId();
        if (cusId == null || cusId.isBlank()) {
            long count = customerRepository.count() + 1;
            cusId = "CUS-" + String.format("%03d", count);
            while (customerRepository.findByCustomerId(cusId).isPresent()) {
                count++;
                cusId = "CUS-" + String.format("%03d", count);
            }
        }

        Customer customer = new Customer(
                cusId,
                request.getName().trim(),
                phone,
                request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "",
                request.getAddress() != null ? request.getAddress().trim() : ""
        );

        return customerRepository.save(customer);
    }

    public Customer updateCustomer(String id, CustomerRequest request) {
        Customer customer = getCustomerById(id);
        String newPhone = request.getPhone().trim();

        if (!customer.getPhone().equals(newPhone) && customerRepository.existsByPhone(newPhone)) {
            throw new BadRequestException("Customer with phone number " + newPhone + " already exists");
        }

        customer.setName(request.getName().trim());
        customer.setPhone(newPhone);
        customer.setEmail(request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "");
        customer.setAddress(request.getAddress() != null ? request.getAddress().trim() : "");

        return customerRepository.save(customer);
    }

    public void deleteCustomer(String id) {
        Customer customer = getCustomerById(id);
        if (!billRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getCustomerId()).isEmpty()) {
            throw new BadRequestException("Cannot delete customer '" + customer.getName() + "' because they have existing invoice history");
        }
        customerRepository.delete(customer);
    }
}
