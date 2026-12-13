package com.smartbill.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartbill.model.*;
import com.smartbill.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final SettingsRepository settingsRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    @Value("${smartbill.seed.admin.name:Administrator}")
    private String adminName;

    @Value("${smartbill.seed.admin.email:admin@smartbill.com}")
    private String adminEmail;

    @Value("${smartbill.seed.admin.password:admin123}")
    private String adminPassword;

    @Value("${smartbill.seed.reset-default-admin:false}")
    private boolean resetDefaultAdmin;

    @Value("${smartbill.seed.cashier.name:Lead Cashier}")
    private String cashierName;

    @Value("${smartbill.seed.cashier.email:cashier@smartbill.com}")
    private String cashierEmail;

    @Value("${smartbill.seed.cashier.password:cashier123}")
    private String cashierPassword;

    public DataSeeder(UserRepository userRepository,
                      CategoryRepository categoryRepository,
                      ProductRepository productRepository,
                      CustomerRepository customerRepository,
                      SettingsRepository settingsRepository,
                      PasswordEncoder passwordEncoder,
                      ObjectMapper objectMapper) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.settingsRepository = settingsRepository;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        seedSettings();
        seedCategories();
        seedProducts();
        seedCustomers();
        logger.info("SmartBill Pro database seeding verified successfully.");
    }

    private void seedUsers() {
        String cleanAdminEmail = adminEmail.trim().toLowerCase();
        Optional<User> existingAdmin = userRepository.findByEmail(cleanAdminEmail);
        if (existingAdmin.isEmpty()) {
            User admin = new User(adminName, cleanAdminEmail, passwordEncoder.encode(adminPassword), Role.ADMIN);
            userRepository.save(admin);
            logger.info("Default Admin seeded: {}", cleanAdminEmail);
        } else {
            User admin = existingAdmin.get();
            boolean changed = false;
            if (!admin.isActive()) {
                admin.setActive(true);
                changed = true;
            }
            if (admin.getRole() != Role.ADMIN) {
                admin.setRole(Role.ADMIN);
                changed = true;
            }
            if (resetDefaultAdmin || admin.getPasswordHash() == null || admin.getPasswordHash().isBlank()) {
                admin.setPasswordHash(passwordEncoder.encode(adminPassword));
                changed = true;
                logger.info("Default Admin password restored for: {}", cleanAdminEmail);
            }
            if (changed) {
                userRepository.save(admin);
            }
        }

        String cleanCashierEmail = cashierEmail.trim().toLowerCase();
        if (!userRepository.existsByEmail(cleanCashierEmail)) {
            User cashier = new User(cashierName, cleanCashierEmail, passwordEncoder.encode(cashierPassword), Role.CASHIER);
            userRepository.save(cashier);
            logger.info("Default Cashier seeded: {}", cleanCashierEmail);
        }
    }

    private void seedSettings() {
        if (settingsRepository.count() == 0) {
            Settings settings = new Settings();
            settings.setShopName("SmartBill Supermarket");
            settings.setAddress("123 Commercial Street, Indiranagar, Bengaluru, Karnataka 560038");
            settings.setPhone("+91 98765 43210");
            settings.setEmail("store@smartbillpro.com");
            settings.setGstin("29AABCU9603R1ZM");
            settings.setShopState("Karnataka");
            settings.setInvoicePrefix("INV");
            settings.setCurrency("₹");
            settings.setInterStateDefault(false);
            settings.setLowStockThreshold(10);
            settings.setInvoiceFooter("Thank you for shopping with SmartBill Pro! Goods once sold can be exchanged within 7 days.");
            settingsRepository.save(settings);
            logger.info("Default store settings initialized.");
        }
    }

    private void seedCategories() {
        List<Category> defaults = Arrays.asList(
                new Category("CAT-001", "Grocery", "Daily cooking staples, grains, flours, oils and spices"),
                new Category("CAT-002", "Electronics", "Accessories, cables, audio, laptops, phones and gadgets"),
                new Category("CAT-003", "Clothing", "Men's, women's, and kid's apparel, footwear and bags"),
                new Category("CAT-004", "Stationery", "Notebooks, pens, calculators, office and school essentials"),
                new Category("CAT-005", "Personal Care", "Soaps, shampoos, oral care, grooming and skin essentials"),
                new Category("CAT-006", "Food and Beverages", "Snacks, packaged beverages, dairy, coffee and tea"),
                new Category("CAT-007", "Others", "Kitchenware, home essentials and miscellaneous goods")
        );

        int inserted = 0;
        for (Category cat : defaults) {
            if (!categoryRepository.existsByCategoryId(cat.getCategoryId())) {
                categoryRepository.save(cat);
                inserted++;
            }
        }
        if (inserted > 0) {
            logger.info("Seeded {} missing default categories.", inserted);
        }
    }

    private void seedProducts() {
        try {
            ClassPathResource resource = new ClassPathResource("seed-products.json");
            try (InputStream is = resource.getInputStream()) {
                List<SeedProductItem> seedItems = objectMapper.readValue(is, new TypeReference<>() {});
                List<Product> toInsert = new ArrayList<>();
                List<Product> toRepair = new ArrayList<>();

                long nextSeq = productRepository.count() + 1;
                for (SeedProductItem item : seedItems) {
                    Optional<Product> existingOpt = productRepository.findByProductId(item.productId);
                    if (existingOpt.isEmpty()) {
                        toInsert.add(new Product(
                                item.productId,
                                item.name,
                                item.categoryId,
                                item.categoryName,
                                item.brand,
                                item.description,
                                item.purchasePrice,
                                item.sellingPrice,
                                item.gstRate,
                                item.stock,
                                item.minimumStock,
                                item.imageUrl
                        ));
                    } else {
                        Product existing = existingOpt.get();
                        // Repair legacy broken Unsplash 404 image URLs if present
                        if (existing.getImageUrl() == null || existing.getImageUrl().isBlank()
                                || existing.getImageUrl().contains("photo-1559591937-e1032c53a7b7")) {
                            existing.setImageUrl(item.imageUrl);
                            toRepair.add(existing);
                        }
                        // If a legacy user-created item occupied this PRD-XXX slot, insert seed item under a free code
                        if (!existing.getName().equalsIgnoreCase(item.name)
                                && !productRepository.existsByNameIgnoreCase(item.name)) {
                            String freeCode = String.format("PRD-%03d", nextSeq++);
                            while (productRepository.existsByProductId(freeCode)) {
                                freeCode = String.format("PRD-%03d", nextSeq++);
                            }
                            toInsert.add(new Product(
                                    freeCode,
                                    item.name,
                                    item.categoryId,
                                    item.categoryName,
                                    item.brand,
                                    item.description,
                                    item.purchasePrice,
                                    item.sellingPrice,
                                    item.gstRate,
                                    item.stock,
                                    item.minimumStock,
                                    item.imageUrl
                            ));
                        }
                    }
                }

                if (!toInsert.isEmpty()) {
                    productRepository.saveAll(toInsert);
                    logger.info("Seeded {} retail products into catalog (total now: {}).",
                            toInsert.size(), productRepository.count());
                }
                if (!toRepair.isEmpty()) {
                    productRepository.saveAll(toRepair);
                    logger.info("Repaired {} product image URLs.", toRepair.size());
                }
            }
        } catch (Exception e) {
            logger.error("Failed to seed products from seed-products.json: {}", e.getMessage(), e);
        }
    }

    private void seedCustomers() {
        if (customerRepository.count() == 0) {
            List<Customer> customers = Arrays.asList(
                    new Customer("CUS-001", "Rahul Sharma", "9876543210", "rahul.sharma@example.com", "14th Main, Indiranagar, Bengaluru"),
                    new Customer("CUS-002", "Priya Nair", "9812345678", "priya.nair@example.com", "5th Block, Koramangala, Bengaluru"),
                    new Customer("CUS-003", "Amit Patel", "9765432109", "amit.patel@example.com", "ITPL Main Road, Whitefield, Bengaluru")
            );
            customerRepository.saveAll(customers);
            logger.info("Default customers seeded ({} customers)", customers.size());
        }
    }

    private static class SeedProductItem {
        public String productId;
        public String name;
        public String categoryId;
        public String categoryName;
        public String brand;
        public String description;
        public BigDecimal purchasePrice;
        public BigDecimal sellingPrice;
        public BigDecimal gstRate;
        public int stock;
        public int minimumStock;
        public String imageUrl;
    }
}
