
import React, { useEffect, useState } from 'react';
import { BillComponent } from './BillComponent';
import type { BillData } from '../types';
import type { OfficeInfo } from '../constants';

interface PrintPreviewModalProps {
  onClose: () => void;
  date: string;
  billData: BillData | null;
  printOnLoad?: boolean;
  officeDetails?: OfficeInfo;
}

const loadedScripts: { [src: string]: Promise<void> } = {};
function loadScript(src: string): Promise<void> {
  if (loadedScripts[src]) {
    return loadedScripts[src];
  }

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Script load error for ${src}`));
    document.head.appendChild(script);
  });

  loadedScripts[src] = promise;
  return promise;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({ onClose, date, billData, printOnLoad = false, officeDetails }) => {
  const [copyCount, setCopyCount] = useState<number>(1);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string>('');
  
  const handleDownloadPdf = async () => {
    if (!billData) return;

    setIsExporting(true);
    setError('');

    try {
        await Promise.all([
            loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'),
            loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js')
        ]);

        if (typeof (window as any).jspdf === 'undefined' || typeof (window as any).html2canvas !== 'function') {
            throw new Error("PDF লাইব্রেরি লোড করা যায়নি।");
        }

        const { jsPDF } = (window as any).jspdf;
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a5'
        });

        const billElements = document.querySelectorAll('.print-preview-modal-overlay .bill-preview-item');
        
        for (let i = 0; i < billElements.length; i++) {
            const element = billElements[i] as HTMLElement;
            const canvas = await (window as any).html2canvas(element, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff'
            });

            const imgData = canvas.toDataURL('image/png');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            
            if (i > 0) {
                pdf.addPage('a5', 'portrait');
            }

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        }

        const safeName = (officeDetails?.name || 'Madina-Overseas').replace(/[^a-zA-Z0-9]/g, '-');
        pdf.save(`${safeName}-Bill-${date}.pdf`);
    } catch (err) {
        console.error("PDF Export Error:", err);
        setError("PDF তৈরি করতে সমস্যা হয়েছে।");
    } finally {
        setIsExporting(false);
    }
  };

  useEffect(() => {
    if (printOnLoad) {
      handleDownloadPdf();
    }
  }, [printOnLoad]);

  const copiesArray = Array.from({ length: Math.max(1, copyCount) }, (_, i) => i);

  return (
    <div className="print-preview-modal-overlay fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="print-preview-modal-body bg-white rounded-lg shadow-2xl w-full max-w-4xl h-[95vh] flex flex-col">
        {/* Header with buttons */}
        <div className="flex-shrink-0 flex flex-wrap justify-between items-center border-b p-4 gap-4">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-bold text-gray-800">প্রিভিউ ও ডাউনলোড</h2>
            <div className="flex items-center bg-gray-100 rounded-lg p-1 border border-gray-300">
              <label htmlFor="copyCount" className="text-sm font-semibold text-gray-600 px-2">কপি:</label>
              <input 
                id="copyCount"
                type="number" 
                min="1" 
                max="10"
                value={copyCount} 
                onChange={(e) => setCopyCount(Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))}
                className="w-12 text-center border-none bg-transparent focus:ring-0 font-bold"
              />
            </div>
          </div>
          <div className="flex flex-col items-end space-y-1">
            <div className="flex space-x-2">
              <button
                onClick={handleDownloadPdf}
                disabled={isExporting}
                className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 transition-colors duration-300 shadow-md flex items-center"
              >
                {isExporting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    ডাউনলোড হচ্ছে...
                  </>
                ) : 'PDF ডাউনলোড করুন'}
              </button>
              <button
                onClick={onClose}
                className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors duration-300"
              >
                বন্ধ করুন
              </button>
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>
        </div>

        {/* A5 Preview Scrollable Area */}
        <div id="print-preview-content-area" className="flex-grow overflow-auto bg-gray-200 p-4 sm:p-8">
          <div className="a5-page-container mx-auto space-y-8" style={{ width: 'fit-content' }}>
            {copiesArray.map((index) => (
              <div key={index} className="bill-preview-item">
                <BillComponent date={date} billData={billData} officeDetails={officeDetails} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
