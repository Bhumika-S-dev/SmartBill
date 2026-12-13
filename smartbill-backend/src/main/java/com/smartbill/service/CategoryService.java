package com.smartbill.service;

import com.smartbill.dto.CategoryRequest;
import com.smartbill.dto.CategoryResponse;
import com.smartbill.exception.BadRequestException;
import com.smartbill.exception.ResourceNotFoundException;
import com.smartbill.model.Category;
import com.smartbill.repository.CategoryRepository;
import com.smartbill.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public CategoryService(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAll().stream()
                .map(cat -> {
                    long count = productRepository.countByCategoryIdAndActiveTrue(cat.getCategoryId());
                    return new CategoryResponse(cat, count);
                })
                .collect(Collectors.toList());
    }

    public Category getCategoryById(String id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));
    }

    public Category createCategory(CategoryRequest request) {
        if (categoryRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw new BadRequestException("Category with name '" + request.getName() + "' already exists");
        }

        String catId = request.getCategoryId();
        if (catId == null || catId.isBlank()) {
            catId = "CAT-" + String.format("%03d", categoryRepository.count() + 1);
        }

        if (categoryRepository.existsByCategoryId(catId)) {
            catId = "CAT-" + System.currentTimeMillis() % 10000;
        }

        Category category = new Category(catId, request.getName().trim(), request.getDescription());
        return categoryRepository.save(category);
    }

    public Category updateCategory(String id, CategoryRequest request) {
        Category category = getCategoryById(id);

        if (!category.getName().equalsIgnoreCase(request.getName().trim()) &&
                categoryRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw new BadRequestException("Category with name '" + request.getName() + "' already exists");
        }

        String newName = request.getName().trim();
        boolean nameChanged = !category.getName().equals(newName);

        category.setName(newName);
        category.setDescription(request.getDescription());
        Category saved = categoryRepository.save(category);

        // Propagate category rename to existing products so snapshots/displays remain consistent
        if (nameChanged) {
            var products = productRepository.findByCategoryId(category.getCategoryId());
            if (!products.isEmpty()) {
                products.forEach(p -> p.setCategoryName(newName));
                productRepository.saveAll(products);
            }
        }
        return saved;
    }

    public void deleteCategory(String id) {
        Category category = getCategoryById(id);
        long assignedProducts = productRepository.countByCategoryIdAndActiveTrue(category.getCategoryId());
        if (assignedProducts > 0) {
            throw new BadRequestException("Cannot delete category '" + category.getName() + "' because "
                    + assignedProducts + " active product(s) are assigned to it");
        }

        categoryRepository.delete(category);
    }
}
