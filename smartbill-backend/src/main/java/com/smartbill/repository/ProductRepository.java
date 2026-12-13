package com.smartbill.repository;

import com.smartbill.model.Product;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends MongoRepository<Product, String> {

    Optional<Product> findByProductId(String productId);

    boolean existsByProductId(String productId);

    boolean existsByNameIgnoreCase(String name);

    List<Product> findByActiveTrue();

    List<Product> findByCategoryId(String categoryId);

    List<Product> findByCategoryIdAndActiveTrue(String categoryId);

    @Query("{ 'active': true, '$or': [ { 'name': { '$regex': ?0, '$options': 'i' } }, { 'productId': { '$regex': ?0, '$options': 'i' } }, { 'brand': { '$regex': ?0, '$options': 'i' } } ] }")
    List<Product> searchProducts(String keyword);

    @Query("{ 'active': true, '$expr': { '$lte': [ '$stock', '$minimumStock' ] } }")
    List<Product> findLowStockProducts();

    long countByActiveTrue();

    long countByCategoryIdAndActiveTrue(String categoryId);
}
