package com.smartbill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "settings")
public class Settings {

    @Id
    private String id;

    private String shopName = "SmartBill Supermarket";
    private String address = "123 Commercial Street, Indiranagar, Bengaluru, Karnataka 560038";
    private String phone = "+91 98765 43210";
    private String email = "support@smartbillpro.com";
    private String gstin = "29AABCU9603R1ZM";
    private String shopState = "Karnataka";
    private String invoicePrefix = "INV";
    private String currency = "₹";
    private boolean interStateDefault = false;
    private int lowStockThreshold = 10;
    private String invoiceFooter = "Thank you for shopping with SmartBill Pro! Goods once sold can be exchanged within 7 days.";
    private String logoUrl = "";

    public Settings() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getShopName() {
        return shopName;
    }

    public void setShopName(String shopName) {
        this.shopName = shopName;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getGstin() {
        return gstin;
    }

    public void setGstin(String gstin) {
        this.gstin = gstin;
    }

    public String getShopState() {
        return shopState;
    }

    public void setShopState(String shopState) {
        this.shopState = shopState;
    }

    public String getInvoicePrefix() {
        return invoicePrefix;
    }

    public void setInvoicePrefix(String invoicePrefix) {
        this.invoicePrefix = invoicePrefix;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public boolean isInterStateDefault() {
        return interStateDefault;
    }

    public void setInterStateDefault(boolean interStateDefault) {
        this.interStateDefault = interStateDefault;
    }

    public int getLowStockThreshold() {
        return lowStockThreshold;
    }

    public void setLowStockThreshold(int lowStockThreshold) {
        this.lowStockThreshold = lowStockThreshold;
    }

    public String getInvoiceFooter() {
        return invoiceFooter;
    }

    public void setInvoiceFooter(String invoiceFooter) {
        this.invoiceFooter = invoiceFooter;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }
}
