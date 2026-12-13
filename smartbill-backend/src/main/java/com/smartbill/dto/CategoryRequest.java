package com.smartbill.dto;

import jakarta.validation.constraints.NotBlank;

public class CategoryRequest {

    private String categoryId;

    @NotBlank(message = "Category name is mandatory")
    private String name;

    private String description;

    public CategoryRequest() {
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
}
