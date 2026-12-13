import React from 'react';
import { Store, Phone, Mail, FileText, CheckCircle2 } from 'lucide-react';

export default function A4Invoice({ bill, settings = {} }) {
  if (!bill) return null;

  return (
    <div className="bg-white text-black p-8 max-w-3xl mx-auto shadow-sm border border-neutral-200 rounded-lg font-sans text-xs print-area">
      {/* Accent Header */}
      <div className="h-1.5 w-full bg-[#111111] mb-6 rounded-full" />

      {/* Top Details */}
      <div className="flex justify-between items-start border-b border-neutral-200 pb-5">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
            {settings.shopName || 'SmartBill Supermarket'}
          </h2>
          <p className="text-neutral-600 mt-1 max-w-sm">{settings.address || 'Commercial Street, Bengaluru, Karnataka'}</p>
          <div className="flex gap-4 mt-2 text-neutral-600 text-[11px]">
            <span>Phone: {settings.phone || '+91 98765 43210'}</span>
            <span>Email: {settings.email || 'support@smartbillpro.com'}</span>
          </div>
          {settings.gstin && (
            <p className="font-bold text-neutral-800 mt-1">GSTIN: {settings.gstin}</p>
          )}
        </div>

        <div className="text-right">
          <span className="inline-block px-2.5 py-1 bg-neutral-100 font-bold text-neutral-900 rounded text-xs mb-2">
            TAX INVOICE
          </span>
          <p className="font-mono font-bold text-neutral-900 text-sm">{bill.invoiceNumber}</p>
          <p className="text-neutral-500 mt-0.5">
            Date: {bill.createdAt ? new Date(bill.createdAt).toLocaleString('en-IN') : 'N/A'}
          </p>
          <p className="text-neutral-500 mt-0.5">Cashier: {bill.createdBy || 'Cashier'}</p>
        </div>
      </div>

      {/* Customer Info Box */}
      <div className="my-5 p-3.5 bg-neutral-50 border border-neutral-200 rounded-md flex justify-between">
        <div>
          <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block">Billed To</span>
          <p className="font-bold text-neutral-900 text-sm mt-0.5">{bill.customerName || 'Walk-in Customer'}</p>
          {bill.customerPhone && (
            <p className="text-neutral-600 mt-0.5">Phone: {bill.customerPhone}</p>
          )}
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block">Tax Territory</span>
          <p className="font-semibold text-neutral-800 mt-0.5">
            {bill.interState ? 'Inter-State Supply (IGST)' : `Intra-State Supply (${settings.shopState || 'State'})`}
          </p>
        </div>
      </div>

      {/* Product Table */}
      <div className="overflow-x-auto my-6">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-y-2 border-neutral-800 bg-neutral-100 text-[11px] font-bold text-neutral-800 uppercase">
              <th className="py-2 px-2 text-center w-8">#</th>
              <th className="py-2 px-3">Item Description</th>
              <th className="py-2 px-2 text-center">Qty</th>
              <th className="py-2 px-3 text-right">Rate</th>
              <th className="py-2 px-3 text-right">Taxable</th>
              <th className="py-2 px-2 text-center">GST %</th>
              <th className="py-2 px-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 text-neutral-700">
            {bill.items?.map((item, idx) => (
              <tr key={idx} className={idx % 2 === 1 ? 'bg-neutral-50/50' : ''}>
                <td className="py-2 px-2 text-center text-neutral-500">{idx + 1}</td>
                <td className="py-2 px-3 font-medium text-neutral-900">
                  {item.productName}
                  {item.brand && <span className="text-neutral-400 text-[10px] block font-normal">{item.brand}</span>}
                </td>
                <td className="py-2 px-2 text-center font-semibold">{item.quantity}</td>
                <td className="py-2 px-3 text-right font-mono">₹{Number(item.unitPrice).toFixed(2)}</td>
                <td className="py-2 px-3 text-right font-mono">₹{Number(item.taxableAmount).toFixed(2)}</td>
                <td className="py-2 px-2 text-center text-neutral-600">{Number(item.gstRate).toFixed(0)}%</td>
                <td className="py-2 px-3 text-right font-mono font-bold text-neutral-900">
                  ₹{Number(item.lineTotal).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Financial Summary & Payment Box */}
      <div className="flex justify-between items-start border-t border-neutral-200 pt-4">
        {/* Payment info on left */}
        <div className="w-1/2 pr-6">
          <div className="p-3 bg-neutral-50 rounded border border-neutral-200">
            <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-xs mb-1">
              <CheckCircle2 className="h-4 w-4" />
              <span>PAYMENT RECEIVED</span>
            </div>
            <p className="text-neutral-600">Method: <strong className="text-neutral-900">{bill.paymentMethod}</strong></p>
            {bill.paymentMethod === 'CASH' ? (
              <div className="mt-1 text-neutral-600">
                <p>Cash Given: ₹{Number(bill.amountReceived || 0).toFixed(2)}</p>
                <p>Change Returned: ₹{Number(bill.changeAmount || 0).toFixed(2)}</p>
              </div>
            ) : (
              bill.paymentReference && (
                <p className="mt-1 text-neutral-600">Ref/Txn: <span className="font-mono">{bill.paymentReference}</span></p>
              )
            )}
          </div>
        </div>

        {/* Totals table on right */}
        <div className="w-1/2 space-y-1.5 text-right font-mono">
          <div className="flex justify-between text-neutral-600">
            <span className="font-sans">Subtotal:</span>
            <span>₹{Number(bill.subtotal || 0).toFixed(2)}</span>
          </div>

          {Number(bill.discountAmount || 0) > 0 && (
            <div className="flex justify-between text-rose-600">
              <span className="font-sans">Discount:</span>
              <span>-₹{Number(bill.discountAmount).toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between text-neutral-600">
            <span className="font-sans">Taxable Value:</span>
            <span>₹{Number(bill.taxableAmount || 0).toFixed(2)}</span>
          </div>

          {bill.interState ? (
            <div className="flex justify-between text-neutral-600">
              <span className="font-sans">IGST:</span>
              <span>₹{Number(bill.igst || 0).toFixed(2)}</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between text-neutral-600">
                <span className="font-sans">CGST:</span>
                <span>₹{Number(bill.cgst || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span className="font-sans">SGST:</span>
                <span>₹{Number(bill.sgst || 0).toFixed(2)}</span>
              </div>
            </>
          )}

          <div className="flex justify-between items-center bg-[#111111] text-white p-2.5 rounded font-sans mt-3">
            <span className="font-bold text-xs">GRAND TOTAL:</span>
            <span className="font-mono text-base font-extrabold">₹{Number(bill.grandTotal || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 pt-4 border-t border-neutral-200 text-center text-neutral-500 text-[11px]">
        <p>{settings.invoiceFooter || 'Thank you for shopping with SmartBill Pro!'}</p>
        <p className="mt-0.5 text-neutral-400 text-[10px]">Computer generated invoice. No signature required.</p>
      </div>
    </div>
  );
}
