import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { Banknote, QrCode, CreditCard, Check, AlertCircle, ArrowRight } from 'lucide-react';

export default function PaymentModal({ isOpen, onClose, totalAmount, onConfirm, loading }) {
  const [method, setMethod] = useState('CASH'); // CASH, UPI, CARD
  const [amountReceived, setAmountReceived] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setAmountReceived(totalAmount ? totalAmount.toFixed(2) : '');
      setReference('');
      setError('');
    }
  }, [isOpen, totalAmount]);

  const receivedNum = parseFloat(amountReceived) || 0;
  const change = method === 'CASH' ? receivedNum - totalAmount : 0;
  const isInsufficient = method === 'CASH' && receivedNum < totalAmount;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (method === 'CASH') {
      if (isInsufficient) {
        setError(`Insufficient payment received! Please collect at least ₹${totalAmount.toFixed(2)}.`);
        return;
      }
    }

    onConfirm({
      paymentMethod: method,
      amountReceived: method === 'CASH' ? receivedNum : totalAmount,
      changeAmount: method === 'CASH' ? Math.max(0, change) : 0,
      paymentReference: reference.trim(),
    });
  };

  const setExact = () => setAmountReceived(totalAmount.toFixed(2));
  const addCash = (extra) => {
    const next = Math.ceil((totalAmount + extra) / 50) * 50;
    setAmountReceived(next.toFixed(2));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Complete Payment & Checkout" maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Total Banner */}
        <div className="bg-neutral-900 dark:bg-white text-white dark:text-black p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-neutral-400 dark:text-neutral-600 uppercase tracking-wider">
              Total Amount Payable
            </p>
            <p className="text-2xl font-black font-mono">₹{totalAmount.toFixed(2)}</p>
          </div>
          <span className="px-2 py-1 rounded bg-white/10 dark:bg-black/10 text-xs font-semibold">
            INR (₹)
          </span>
        </div>

        {/* Payment Method Selector */}
        <div>
          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
            Select Payment Method
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'CASH', label: 'Cash', icon: Banknote },
              { id: 'UPI', label: 'UPI / QR', icon: QrCode },
              { id: 'CARD', label: 'Card', icon: CreditCard },
            ].map((item) => {
              const Icon = item.icon;
              const active = method === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMethod(item.id)}
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-semibold transition-all ${
                    active
                      ? 'border-[#111111] dark:border-white bg-[#111111] dark:bg-white text-white dark:text-black shadow-sm'
                      : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Icon className="h-5 w-5 mb-1" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Method Specific Details */}
        {method === 'CASH' && (
          <div className="space-y-3 bg-neutral-50 dark:bg-neutral-900/60 p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Cash Tendered / Amount Received (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
                placeholder="0.00"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono text-base font-bold focus:ring-1 focus:ring-neutral-900 outline-none"
              />
            </div>

            {/* Quick cash denomination chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={setExact}
                className="px-2 py-1 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-[11px] font-semibold hover:bg-neutral-300"
              >
                Exact (₹{totalAmount.toFixed(0)})
              </button>
              <button
                type="button"
                onClick={() => addCash(10)}
                className="px-2 py-1 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-[11px] font-semibold hover:bg-neutral-300"
              >
                Round +₹50
              </button>
              <button
                type="button"
                onClick={() => addCash(100)}
                className="px-2 py-1 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-[11px] font-semibold hover:bg-neutral-300"
              >
                Round +₹100
              </button>
            </div>

            {/* Change Calculation Box */}
            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-700 flex justify-between items-center text-xs">
              <span className="font-semibold text-neutral-600 dark:text-neutral-400">Change Due:</span>
              <span
                className={`font-mono text-sm font-bold ${
                  isInsufficient ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {isInsufficient
                  ? `Short: ₹${Math.abs(change).toFixed(2)}`
                  : `₹${change.toFixed(2)}`}
              </span>
            </div>
          </div>
        )}

        {method === 'UPI' && (
          <div className="space-y-3 bg-neutral-50 dark:bg-neutral-900/60 p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-center">
            <div className="flex justify-center my-2">
              <div className="p-3 bg-white rounded-lg border border-neutral-200 shadow-sm inline-block">
                <QrCode className="h-24 w-24 text-neutral-900" />
              </div>
            </div>
            <p className="text-xs text-neutral-500">
              Scan via Google Pay, PhonePe, Paytm, or BHIM UPI app
            </p>
            <div>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Optional: UPI UTR / Txn Reference"
                className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-xs outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>
          </div>
        )}

        {method === 'CARD' && (
          <div className="space-y-3 bg-neutral-50 dark:bg-neutral-900/60 p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              Please swipe or tap customer's Debit/Credit card on POS terminal.
            </p>
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                POS Approval / Auth Code (Optional)
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g., AUTH-948122"
                className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-xs outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || isInsufficient}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 transition-all shadow-md"
          >
            <span>{loading ? 'Processing...' : 'Confirm & Finalize Bill'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </Modal>
  );
}
