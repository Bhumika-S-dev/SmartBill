package com.smartbill.service;

import com.smartbill.model.Bill;
import com.smartbill.model.BillItem;
import com.smartbill.model.Settings;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.format.DateTimeFormatter;

@Service
public class PdfInvoiceService {

    private static final Logger logger = LoggerFactory.getLogger(PdfInvoiceService.class);
    private final SettingsService settingsService;

    public PdfInvoiceService(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    public byte[] generateInvoicePdf(Bill bill) throws IOException {
        Settings settings = settingsService.getSettings();

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream baos = new ByteArrayOutputStream()) {

            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);

            PDType1Font fontBold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            PDType1Font fontRegular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDType1Font fontItalic = new PDType1Font(Standard14Fonts.FontName.HELVETICA_OBLIQUE);

            try (PDPageContentStream cs = new PDPageContentStream(document, page)) {
                float margin = 40;
                float y = 800;

                // --- HEADER ACCENT BAR ---
                cs.setNonStrokingColor(17 / 255f, 24 / 255f, 39 / 255f); // Deep charcoal #111827
                cs.addRect(margin, y - 5, 515, 6);
                cs.fill();

                y -= 25;

                // --- STORE & TAX INVOICE TITLE ---
                cs.setNonStrokingColor(0, 0, 0);
                cs.beginText();
                cs.setFont(fontBold, 20);
                cs.newLineAtOffset(margin, y);
                cs.showText(settings.getShopName() != null ? settings.getShopName() : "SmartBill Retail");
                cs.endText();

                cs.beginText();
                cs.setFont(fontBold, 16);
                cs.newLineAtOffset(420, y);
                cs.showText("TAX INVOICE");
                cs.endText();

                y -= 15;
                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(margin, y);
                cs.showText(settings.getAddress() != null ? settings.getAddress() : "");
                cs.endText();

                cs.beginText();
                cs.setFont(fontBold, 9);
                cs.newLineAtOffset(420, y);
                cs.showText("Invoice #: " + bill.getInvoiceNumber());
                cs.endText();

                y -= 12;
                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(margin, y);
                cs.showText("Phone: " + settings.getPhone() + "  |  Email: " + settings.getEmail());
                cs.endText();

                String formattedDate = bill.getCreatedAt() != null
                        ? bill.getCreatedAt().format(DateTimeFormatter.ofPattern("dd-MMM-yyyy HH:mm"))
                        : "";
                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(420, y);
                cs.showText("Date: " + formattedDate);
                cs.endText();

                y -= 12;
                if (settings.getGstin() != null && !settings.getGstin().isBlank()) {
                    cs.beginText();
                    cs.setFont(fontBold, 9);
                    cs.newLineAtOffset(margin, y);
                    cs.showText("GSTIN: " + settings.getGstin());
                    cs.endText();
                }

                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(420, y);
                cs.showText("Cashier: " + (bill.getCreatedBy() != null ? bill.getCreatedBy() : "Staff"));
                cs.endText();

                y -= 20;

                // --- CUSTOMER INFORMATION CARD ---
                cs.setNonStrokingColor(245 / 255f, 245 / 255f, 245 / 255f);
                cs.addRect(margin, y - 30, 515, 30);
                cs.fill();

                cs.setNonStrokingColor(0, 0, 0);
                cs.beginText();
                cs.setFont(fontBold, 9);
                cs.newLineAtOffset(margin + 10, y - 12);
                cs.showText("BILLED TO:");
                cs.endText();

                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(margin + 75, y - 12);
                cs.showText(bill.getCustomerName() != null ? bill.getCustomerName() : "Walk-in Customer");
                cs.endText();

                if (bill.getCustomerPhone() != null && !bill.getCustomerPhone().isBlank()) {
                    cs.beginText();
                    cs.setFont(fontRegular, 9);
                    cs.newLineAtOffset(margin + 300, y - 12);
                    cs.showText("Contact: " + bill.getCustomerPhone());
                    cs.endText();
                }

                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(margin + 10, y - 24);
                cs.showText("Place of Supply: " + (bill.isInterState() ? "Inter-State (IGST)" : "Intra-State (" + settings.getShopState() + ")"));
                cs.endText();

                y -= 45;

                // --- ITEMS TABLE HEADER ---
                cs.setNonStrokingColor(30 / 255f, 41 / 255f, 59 / 255f); // Slate 800
                cs.addRect(margin, y - 16, 515, 20);
                cs.fill();

                cs.setNonStrokingColor(1, 1, 1);
                cs.setFont(fontBold, 8);

                cs.beginText();
                cs.newLineAtOffset(margin + 6, y - 4);
                cs.showText("#");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(margin + 25, y - 4);
                cs.showText("ITEM DESCRIPTION");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(margin + 230, y - 4);
                cs.showText("QTY");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(margin + 270, y - 4);
                cs.showText("RATE");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(margin + 330, y - 4);
                cs.showText("TAXABLE");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(margin + 400, y - 4);
                cs.showText("GST");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(margin + 460, y - 4);
                cs.showText("TOTAL");
                cs.endText();

                y -= 20;

                // --- ITEMS TABLE ROWS ---
                int index = 1;
                for (BillItem item : bill.getItems()) {
                    if (y < 120) {
                        break; // fit within standard single page invoice
                    }

                    if (index % 2 == 0) {
                        cs.setNonStrokingColor(248 / 255f, 250 / 255f, 252 / 255f);
                        cs.addRect(margin, y - 12, 515, 16);
                        cs.fill();
                    }

                    cs.setNonStrokingColor(0, 0, 0);
                    cs.setFont(fontRegular, 8);

                    cs.beginText();
                    cs.newLineAtOffset(margin + 6, y);
                    cs.showText(String.valueOf(index));
                    cs.endText();

                    String prodName = item.getProductName();
                    if (prodName.length() > 36) {
                        prodName = prodName.substring(0, 33) + "...";
                    }
                    cs.beginText();
                    cs.newLineAtOffset(margin + 25, y);
                    cs.showText(prodName);
                    cs.endText();

                    cs.beginText();
                    cs.newLineAtOffset(margin + 235, y);
                    cs.showText(String.valueOf(item.getQuantity()));
                    cs.endText();

                    cs.beginText();
                    cs.newLineAtOffset(margin + 270, y);
                    cs.showText("INR " + item.getUnitPrice());
                    cs.endText();

                    cs.beginText();
                    cs.newLineAtOffset(margin + 330, y);
                    cs.showText("INR " + item.getTaxableAmount());
                    cs.endText();

                    cs.beginText();
                    cs.newLineAtOffset(margin + 400, y);
                    cs.showText(item.getGstRate() + "%");
                    cs.endText();

                    cs.beginText();
                    cs.setFont(fontBold, 8);
                    cs.newLineAtOffset(margin + 460, y);
                    cs.showText("INR " + item.getLineTotal());
                    cs.endText();

                    y -= 16;
                    index++;
                }

                // --- SEPARATOR LINE ---
                cs.setStrokingColor(203 / 255f, 213 / 255f, 225 / 255f);
                cs.setLineWidth(1f);
                cs.moveTo(margin, y);
                cs.lineTo(margin + 515, y);
                cs.stroke();

                y -= 15;

                // --- FINANCIAL TOTALS BOX ---
                float totalsX = margin + 310;
                float valuesX = margin + 440;

                cs.setFont(fontRegular, 9);

                cs.beginText();
                cs.newLineAtOffset(totalsX, y);
                cs.showText("Subtotal:");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(valuesX, y);
                cs.showText("INR " + bill.getSubtotal());
                cs.endText();

                if (bill.getDiscountAmount().compareTo(java.math.BigDecimal.ZERO) > 0) {
                    y -= 13;
                    cs.beginText();
                    cs.newLineAtOffset(totalsX, y);
                    cs.showText("Discount Applied:");
                    cs.endText();

                    cs.beginText();
                    cs.newLineAtOffset(valuesX, y);
                    cs.showText("- INR " + bill.getDiscountAmount());
                    cs.endText();
                }

                y -= 13;
                cs.beginText();
                cs.newLineAtOffset(totalsX, y);
                cs.showText("Taxable Value:");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(valuesX, y);
                cs.showText("INR " + bill.getTaxableAmount());
                cs.endText();

                if (bill.isInterState()) {
                    y -= 13;
                    cs.beginText();
                    cs.newLineAtOffset(totalsX, y);
                    cs.showText("Integrated GST (IGST):");
                    cs.endText();

                    cs.beginText();
                    cs.newLineAtOffset(valuesX, y);
                    cs.showText("INR " + bill.getIgst());
                    cs.endText();
                } else {
                    y -= 13;
                    cs.beginText();
                    cs.newLineAtOffset(totalsX, y);
                    cs.showText("Central GST (CGST):");
                    cs.endText();

                    cs.beginText();
                    cs.newLineAtOffset(valuesX, y);
                    cs.showText("INR " + bill.getCgst());
                    cs.endText();

                    y -= 13;
                    cs.beginText();
                    cs.newLineAtOffset(totalsX, y);
                    cs.showText("State GST (SGST):");
                    cs.endText();

                    cs.beginText();
                    cs.newLineAtOffset(valuesX, y);
                    cs.showText("INR " + bill.getSgst());
                    cs.endText();
                }

                // Grand Total Highlight
                y -= 18;
                cs.setNonStrokingColor(17 / 255f, 24 / 255f, 39 / 255f);
                cs.addRect(totalsX - 10, y - 6, 215, 22);
                cs.fill();

                cs.setNonStrokingColor(1, 1, 1);
                cs.setFont(fontBold, 11);
                cs.beginText();
                cs.newLineAtOffset(totalsX, y);
                cs.showText("GRAND TOTAL:");
                cs.endText();

                cs.beginText();
                cs.newLineAtOffset(valuesX, y);
                cs.showText("INR " + bill.getGrandTotal());
                cs.endText();

                // Payment Info Box on Left
                float payY = y + 30;
                cs.setNonStrokingColor(0, 0, 0);
                cs.setFont(fontBold, 9);
                cs.beginText();
                cs.newLineAtOffset(margin + 10, payY);
                cs.showText("Payment Details:");
                cs.endText();

                cs.setFont(fontRegular, 9);
                payY -= 13;
                cs.beginText();
                cs.newLineAtOffset(margin + 10, payY);
                cs.showText("Mode: " + bill.getPaymentMethod() + "   |   Status: " + bill.getPaymentStatus());
                cs.endText();

                if ("CASH".equalsIgnoreCase(bill.getPaymentMethod())) {
                    payY -= 13;
                    cs.beginText();
                    cs.newLineAtOffset(margin + 10, payY);
                    cs.showText("Amount Received: INR " + bill.getAmountReceived() + "   |   Change: INR " + bill.getChangeAmount());
                    cs.endText();
                } else if (bill.getPaymentReference() != null && !bill.getPaymentReference().isBlank()) {
                    payY -= 13;
                    cs.beginText();
                    cs.newLineAtOffset(margin + 10, payY);
                    cs.showText("Ref/Txn ID: " + bill.getPaymentReference());
                    cs.endText();
                }

                // Footer note
                y -= 35;
                cs.setNonStrokingColor(100 / 255f, 116 / 255f, 139 / 255f);
                cs.setFont(fontItalic, 8);
                cs.beginText();
                cs.newLineAtOffset(margin, y);
                cs.showText(settings.getInvoiceFooter() != null ? settings.getInvoiceFooter() : "Thank you for your business!");
                cs.endText();
            }

            document.save(baos);
            return baos.toByteArray();
        }
    }
}
