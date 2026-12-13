package com.smartbill.service;

import com.smartbill.dto.ProductRequest;
import com.smartbill.exception.BadRequestException;
import com.smartbill.exception.ResourceNotFoundException;
import com.smartbill.model.Category;
import com.smartbill.model.Product;
import com.smartbill.repository.BillRepository;
import com.smartbill.repository.CategoryRepository;
import com.smartbill.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final BillRepository billRepository;

    public ProductService(ProductRepository productRepository,
                          CategoryRepository categoryRepository,
                          BillRepository billRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.billRepository = billRepository;
    }

    public List<Product> getAllProducts(boolean activeOnly) {
        if (activeOnly) {
            return productRepository.findByActiveTrue();
        }
        return productRepository.findAll();
    }

    public Product getProductById(String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }

    public Product getProductByProductId(String productId) {
        return productRepository.findByProductId(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with product ID: " + productId));
    }

    public List<Product> searchProducts(String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return productRepository.findByActiveTrue();
        }
        return productRepository.searchProducts(keyword.trim());
    }

    public List<Product> getProductsByCategory(String categoryId) {
        if (categoryId == null || categoryId.equalsIgnoreCase("ALL")) {
            return productRepository.findByActiveTrue();
        }
        return productRepository.findByCategoryIdAndActiveTrue(categoryId);
    }

    public List<Product> getLowStockProducts() {
        return productRepository.findLowStockProducts();
    }

    public Product createProduct(ProductRequest request) {
        String prodId = request.getProductId();
        if (prodId == null || prodId.isBlank()) {
            prodId = "PRD-" + String.format("%03d", productRepository.count() + 1);
        }

        if (productRepository.existsByProductId(prodId)) {
            prodId = "PRD-" + System.currentTimeMillis() % 100000;
        }

        Category category = categoryRepository.findByCategoryId(request.getCategoryId())
                .orElseGet(() -> categoryRepository.findById(request.getCategoryId())
                        .orElseThrow(() -> new BadRequestException("Invalid category: " + request.getCategoryId())));

        Product product = new Product(
                prodId,
                request.getName().trim(),
                category.getCategoryId(),
                category.getName(),
                request.getBrand() != null ? request.getBrand().trim() : "",
                request.getDescription(),
                request.getPurchasePrice(),
                request.getSellingPrice(),
                request.getGstRate(),
                request.getStock(),
                request.getMinimumStock(),
                request.getImageUrl()
        );

        return productRepository.save(product);
    }

    public Product updateProduct(String id, ProductRequest request) {
        Product product = getProductById(id);

        Category category = categoryRepository.findByCategoryId(request.getCategoryId())
                .orElseGet(() -> categoryRepository.findById(request.getCategoryId())
                        .orElseThrow(() -> new BadRequestException("Invalid category: " + request.getCategoryId())));

        product.setName(request.getName().trim());
        product.setCategoryId(category.getCategoryId());
        product.setCategoryName(category.getName());
        product.setBrand(request.getBrand() != null ? request.getBrand().trim() : "");
        product.setDescription(request.getDescription());
        product.setPurchasePrice(request.getPurchasePrice());
        product.setSellingPrice(request.getSellingPrice());
        product.setGstRate(request.getGstRate());
        product.setStock(request.getStock());
        product.setMinimumStock(request.getMinimumStock());
        if (request.getImageUrl() != null) {
            product.setImageUrl(request.getImageUrl());
        }
        product.setUpdatedAt(LocalDateTime.now());

        return productRepository.save(product);
    }

    public void deleteProduct(String id) {
        Product product = getProductById(id);

        // Efficient indexed query check to prevent loading all bills into memory
        boolean referencedInBills = billRepository.existsByItemsProductId(product.getProductId());

        if (referencedInBills) {
            // Soft delete to protect financial audit integrity
            product.setActive(false);
            product.setUpdatedAt(LocalDateTime.now());
            productRepository.save(product);
        } else {
            productRepository.delete(product);
        }
    }
}
