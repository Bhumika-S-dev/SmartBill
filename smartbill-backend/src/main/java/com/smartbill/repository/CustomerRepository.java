package com.smartbill.repository;

import com.smartbill.model.Customer;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerRepository extends MongoRepository<Customer, String> {

    Optional<Customer> findByCustomerId(String customerId);

    Optional<Customer> findByPhone(String phone);

    boolean existsByCustomerId(String customerId);

    boolean existsByPhone(String phone);

    @Query("{ '$or': [ { 'name': { '$regex': ?0, '$options': 'i' } }, { 'phone': { '$regex': ?0, '$options': 'i' } }, { 'email': { '$regex': ?0, '$options': 'i' } } ] }")
    List<Customer> searchCustomers(String keyword);
}
