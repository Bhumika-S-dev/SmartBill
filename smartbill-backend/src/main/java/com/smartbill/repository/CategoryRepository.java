package com.smartbill.repository;

import com.smartbill.model.Category;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CategoryRepository extends MongoRepository<Category, String> {

    Optional<Category> findByCategoryId(String categoryId);

    Optional<Category> findByNameIgnoreCase(String name);

    boolean existsByCategoryId(String categoryId);

    boolean existsByNameIgnoreCase(String name);
}
