import React, { useState } from 'react';
import Modal from '../common/Modal';
import A4Invoice from './A4Invoice';
import ThermalReceipt from './ThermalReceipt';
import { Download, Printer, FileText, Receipt } from 'lucide-react';
import { billingService } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function InvoiceModal({ isOpen, onClose, bill, settings }) {
  const [format, setFormat] = useState('a4'); // 'a4' or 'thermal'
  const [downloading, setDownloading] = useState(false);
  const toast = useToast();

  if (!bill) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      await billingService.downloadPdf(bill.invoiceNumber);
      toast.success(`Downloaded Invoice-${bill.invoiceNumber}.pdf`);
    } catch (err) {
      toast.error(err.message || 'Failed to download invoice PDF');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Invoice #${bill.invoiceNumber}`}
      maxWidth="max-w-4xl"
    >
      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-neutral-200 dark:border-neutral-800 no-print">
        {/* Format Selector Tabs */}
        <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
          <button
            onClick={() => setFormat('a4')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              format === 'a4'
                ? 'bg-white dark:bg-[#111111] text-black dark:text-white shadow-sm'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>A4 Tax Invoice</span>
          </button>
          <button
            onClick={() => setFormat('thermal')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              format === 'thermal'
                ? 'bg-white dark:bg-[#111111] text-black dark:text-white shadow-sm'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Thermal Receipt (POS)</span>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200 transition-colors disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shadow-sm"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Invoice</span>
          </button>
        </div>
      </div>

      {/* Invoice Viewer Preview */}
      <div className="overflow-y-auto max-h-[70vh] bg-neutral-100 dark:bg-neutral-950 p-4 rounded-lg flex justify-center">
        {format === 'a4' ? (
          <A4Invoice bill={bill} settings={settings} />
        ) : (
          <ThermalReceipt bill={bill} settings={settings} />
        )}
      </div>
    </Modal>
  );
}
