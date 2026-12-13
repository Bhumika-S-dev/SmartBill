import React from 'react';

export default function ThermalReceipt({ bill, settings = {} }) {
  if (!bill) return null;

  return (
    <div className="bg-white text-black p-4 w-[320px] mx-auto shadow-sm border border-neutral-300 rounded font-mono text-[11px] print-area leading-tight">
      {/* Header */}
      <div className="text-center pb-2">
        <h3 className="font-bold text-sm tracking-tight">{settings.shopName || 'SmartBill Supermarket'}</h3>
        <p className="text-[10px] mt-0.5">{settings.address || 'Commercial St, Bengaluru'}</p>
        <p className="text-[10px]">Ph: {settings.phone || '9876543210'}</p>
        {settings.gstin && <p className="text-[10px] font-bold">GSTIN: {settings.gstin}</p>}
      </div>

      <div className="border-b border-dashed border-black my-2" />

      {/* Invoice Meta */}
      <div className="text-[10px] space-y-0.5">
        <div className="flex justify-between">
          <span>RCIPT #: {bill.invoiceNumber}</span>
          <span>{bill.createdAt ? new Date(bill.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
        </div>
        <div className="flex justify-between">
          <span>DATE: {bill.createdAt ? new Date(bill.createdAt).toLocaleDateString() : ''}</span>
          <span>OP: {bill.createdBy || 'Cashier'}</span>
        </div>
        <p>CUST: {bill.customerName || 'Walk-in'}</p>
      </div>

      <div className="border-b border-dashed border-black my-2" />

      {/* Items List */}
      <div>
        <div className="flex justify-between font-bold text-[10px] pb-1 border-b border-black">
          <span>ITEM</span>
          <span>QTY x RATE</span>
          <span>AMT</span>
        </div>
        <div className="py-1 space-y-1.5">
          {bill.items?.map((item, idx) => (
            <div key={idx} className="text-[10px]">
              <div className="font-semibold truncate">{item.productName}</div>
              <div className="flex justify-between text-neutral-700">
                <span>{item.quantity} x ₹{Number(item.unitPrice).toFixed(2)} (GST {Number(item.gstRate).toFixed(0)}%)</span>
                <span className="font-bold text-black">₹{Number(item.lineTotal).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-b border-dashed border-black my-2" />

      {/* Financials */}
      <div className="space-y-1 text-[10px]">
        <div className="flex justify-between">
          <span>Subtotal:</span>
          <span>₹{Number(bill.subtotal || 0).toFixed(2)}</span>
        </div>
        {Number(bill.discountAmount || 0) > 0 && (
          <div className="flex justify-between text-black">
            <span>Discount:</span>
            <span>-₹{Number(bill.discountAmount).toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Taxable:</span>
          <span>₹{Number(bill.taxableAmount || 0).toFixed(2)}</span>
        </div>
        {bill.interState ? (
          <div className="flex justify-between">
            <span>IGST:</span>
            <span>₹{Number(bill.igst || 0).toFixed(2)}</span>
          </div>
        ) : (
          <>
            <div className="flex justify-between">
              <span>CGST:</span>
              <span>₹{Number(bill.cgst || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>SGST:</span>
              <span>₹{Number(bill.sgst || 0).toFixed(2)}</span>
            </div>
          </>
        )}
        <div className="border-b border-black my-1" />
        <div className="flex justify-between font-bold text-xs pt-0.5">
          <span>TOTAL:</span>
          <span>₹{Number(bill.grandTotal || 0).toFixed(2)}</span>
        </div>
        <div className="border-b border-black my-1" />
        <div className="flex justify-between text-[10px]">
          <span>PAID BY ({bill.paymentMethod}):</span>
          <span>₹{Number(bill.amountReceived || bill.grandTotal).toFixed(2)}</span>
        </div>
        {bill.paymentMethod === 'CASH' && Number(bill.changeAmount || 0) > 0 && (
          <div className="flex justify-between text-[10px] font-semibold">
            <span>CHANGE:</span>
            <span>₹{Number(bill.changeAmount).toFixed(2)}</span>
          </div>
        )}
      </div>

      <div className="border-b border-dashed border-black my-3" />

      {/* Footer */}
      <div className="text-center text-[10px] space-y-0.5">
        <p className="font-semibold">*** THANK YOU ***</p>
        <p>Please visit again!</p>
        <p className="text-[9px] text-neutral-600 mt-1">SmartBill Pro POS System</p>
      </div>
    </div>
  );
}
