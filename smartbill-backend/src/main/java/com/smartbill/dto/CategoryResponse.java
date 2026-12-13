package com.smartbill.dto;

import com.smartbill.model.Category;

import java.time.LocalDateTime;

public class CategoryResponse {

    private String id;
    private String categoryId;
    private String name;
    private String description;
    private long productCount;
    private LocalDateTime createdAt;

    public CategoryResponse() {
    }

    public CategoryResponse(Category category, long productCount) {
        this.id = category.getId();
        this.categoryId = category.getCategoryId();
        this.name = category.getName();
        this.description = category.getDescription();
        this.productCount = productCount;
        this.createdAt = category.getCreatedAt();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(String categoryId) {
        this.categoryId = categoryId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public long getProductCount() {
        return productCount;
    }

    public void setProductCount(long productCount) {
        this.productCount = productCount;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
