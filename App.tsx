
import React, { useState, useMemo } from 'react';
import { OFFICE_DETAILS, AGENCY_PRESETS, OfficeInfo, COST_STRUCTURE, COUNTRIES, CountryKey } from './constants';
import type { BillData, BillItem, BillEntry, BillSectionData, CommonCostsBill } from './types';
import { BillComponent } from './components/BillComponent';
import { PrintPreviewModal } from './components/PrintPreviewModal';

interface AppProps {
  isEmbedded?: boolean;
}

declare global {
  interface Window {
    jspdf: any;
    html2canvas: any;
  }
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

const sortOrder: { [key: string]: number } = {
  'পে-অর্ডার': 1,
  'Insurance Fee': 2,
  'চালান': 3,
  'গ্রুপ চালান (দক্ষ)': 4,
  'গ্রুপ চালান (অদক্ষ)': 5,
  'NOC Stamp': 6,
  'কমিশন': 10,
  'ফাইল স্ট্যাম্প': 11,
};

const customSort = (a: BillItem, b: BillItem) => {
  const orderA = sortOrder[a.description] || 99;
  const orderB = sortOrder[b.description] || 99;
  if (orderA !== orderB) {
      return orderA - orderB;
  }
  return a.description.localeCompare(b.description, 'bn');
};


const App: React.FC<AppProps> = ({ isEmbedded = false }) => {
  const [currentMaleWorkers, setCurrentMaleWorkers] = useState<number>(0);
  const [currentFemaleWorkers, setCurrentFemaleWorkers] = useState<number>(0);
  
  const [currentGroupSkilledMale, setCurrentGroupSkilledMale] = useState<number>(0);
  const [currentGroupSkilledFemale, setCurrentGroupSkilledFemale] = useState<number>(0);
  const [currentGroupUnskilledMale, setCurrentGroupUnskilledMale] = useState<number>(0);
  const [currentGroupUnskilledFemale, setCurrentGroupUnskilledFemale] = useState<number>(0);

  const [currentCountry, setCurrentCountry] = useState<CountryKey>('SAUDI_ARABIA');
  const [fileStampCount, setFileStampCount] = useState<number>(0);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [billEntries, setBillEntries] = useState<BillEntry[]>([]);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string>('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [startPrintOnLoad, setStartPrintOnLoad] = useState(false);

  const [selectedAgencyKey, setSelectedAgencyKey] = useState<'MADINA' | 'PROGRESS' | 'CUSTOM'>('MADINA');
  const [officeDetails, setOfficeDetails] = useState<OfficeInfo>({
    name: AGENCY_PRESETS.MADINA.name,
    rl: AGENCY_PRESETS.MADINA.rl,
    address: AGENCY_PRESETS.MADINA.address,
  });
  const [showAgencyEdit, setShowAgencyEdit] = useState<boolean>(false);

  const handleSelectAgency = (key: 'MADINA' | 'PROGRESS' | 'CUSTOM') => {
    setSelectedAgencyKey(key);
    if (key === 'MADINA') {
      setOfficeDetails({ ...AGENCY_PRESETS.MADINA });
    } else if (key === 'PROGRESS') {
      setOfficeDetails({ ...AGENCY_PRESETS.PROGRESS });
    }
  };

  const [rates, setRates] = useState({
    payOrder: COST_STRUCTURE.PAY_ORDER, // 5500
    insuranceFee: COST_STRUCTURE.INSURANCE_FEE, // 1000
    individualChalan: COST_STRUCTURE.INDIVIDUAL_CHALAN, // 500
    groupChalanSkilled: COST_STRUCTURE.GROUP_CHALAN_SKILLED, // 1200
    groupChalanUnskilled: COST_STRUCTURE.GROUP_CHALAN_UNSKILLED, // 800
    onapottinama: COST_STRUCTURE.ONAPOTTINAMA, // 300
    commission: COST_STRUCTURE.COMMISSION, // 115
    fileStamp: COST_STRUCTURE.FILE_STAMP, // 300
  });
  const [showRateSettings, setShowRateSettings] = useState(false);
  const [validationError, setValidationError] = useState<string>('');

  const billData = useMemo<BillData | null>(() => {
    if (billEntries.length === 0) {
      return null;
    }

    const entriesByCountry = billEntries.reduce((acc, entry) => {
        const countryKey = entry.country;
        if (!acc[countryKey]) {
            acc[countryKey] = [];
        }
        acc[countryKey].push(entry);
        return acc;
    }, {} as Record<CountryKey, BillEntry[]>);

    const sections: BillSectionData[] = [];
    let grandTotal = 0;
    
    const allAggregates = billEntries.reduce((acc, entry) => {
        acc.totalMale += entry.numMaleWorkers;
        acc.totalFemale += entry.numFemaleWorkers;
        acc.totalGroupSkilledMale += entry.numGroupSkilledMale;
        acc.totalGroupSkilledFemale += entry.numGroupSkilledFemale;
        acc.totalGroupUnskilledMale += entry.numGroupUnskilledMale;
        acc.totalGroupUnskilledFemale += entry.numGroupUnskilledFemale;
        return acc;
    }, { 
      totalMale: 0, totalFemale: 0, 
      totalGroupSkilledMale: 0, totalGroupSkilledFemale: 0, 
      totalGroupUnskilledMale: 0, totalGroupUnskilledFemale: 0 
    });

    (Object.keys(entriesByCountry) as CountryKey[]).forEach(countryKey => {
        const countryName = COUNTRIES[countryKey];
        const countryEntries = entriesByCountry[countryKey];

        const countryAggregates = countryEntries.reduce((acc, entry) => {
            acc.male += entry.numMaleWorkers;
            acc.female += entry.numFemaleWorkers;
            acc.gSkilledMale += entry.numGroupSkilledMale;
            acc.gSkilledFemale += entry.numGroupSkilledFemale;
            acc.gUnskilledMale += entry.numGroupUnskilledMale;
            acc.gUnskilledFemale += entry.numGroupUnskilledFemale;
            return acc;
        }, { 
          male: 0, female: 0, 
          gSkilledMale: 0, gSkilledFemale: 0, 
          gUnskilledMale: 0, gUnskilledFemale: 0 
        });

        if (countryAggregates.male > 0) {
            const items: BillItem[] = [
                { description: 'পে-অর্ডার', quantity: countryAggregates.male, rate: rates.payOrder, total: countryAggregates.male * rates.payOrder },
                ...(rates.insuranceFee > 0 ? [{ description: 'Insurance Fee', quantity: countryAggregates.male, rate: rates.insuranceFee, total: countryAggregates.male * rates.insuranceFee }] : []),
                { description: 'চালান', quantity: countryAggregates.male, rate: rates.individualChalan, total: countryAggregates.male * rates.individualChalan }
            ];
            const subTotal = items.reduce((sum, item) => sum + item.total, 0);
            grandTotal += subTotal;
            sections.push({
                title: `${countryName} - পুরুষ কর্মী`,
                items: items.sort(customSort),
                subTotal,
                totalWorkers: countryAggregates.male,
            });
        }

        if (countryAggregates.female > 0) {
            const items: BillItem[] = [
                { description: 'পে-অর্ডার', quantity: countryAggregates.female, rate: rates.payOrder, total: countryAggregates.female * rates.payOrder },
                ...(rates.insuranceFee > 0 ? [{ description: 'Insurance Fee', quantity: countryAggregates.female, rate: rates.insuranceFee, total: countryAggregates.female * rates.insuranceFee }] : []),
                { description: 'চালান', quantity: countryAggregates.female, rate: rates.individualChalan, total: countryAggregates.female * rates.individualChalan },
                { description: 'NOC Stamp', quantity: countryAggregates.female, rate: rates.onapottinama, total: countryAggregates.female * rates.onapottinama }
            ];
            const subTotal = items.reduce((sum, item) => sum + item.total, 0);
            grandTotal += subTotal;
            sections.push({
                title: `${countryName} - মহিলা কর্মী`,
                items: items.sort(customSort),
                subTotal,
                totalWorkers: countryAggregates.female,
            });
        }

        const totalGroupSkilled = countryAggregates.gSkilledMale + countryAggregates.gSkilledFemale;
        const totalGroupUnskilled = countryAggregates.gUnskilledMale + countryAggregates.gUnskilledFemale;
        
        if (totalGroupSkilled > 0 || totalGroupUnskilled > 0) {
            const items: BillItem[] = [];
            const totalGroupInCountry = totalGroupSkilled + totalGroupUnskilled;

            items.push({ 
                description: 'পে-অর্ডার', 
                quantity: totalGroupInCountry, 
                rate: rates.payOrder, 
                total: totalGroupInCountry * rates.payOrder 
            });

            if (rates.insuranceFee > 0) {
                items.push({ 
                    description: 'Insurance Fee', 
                    quantity: totalGroupInCountry, 
                    rate: rates.insuranceFee, 
                    total: totalGroupInCountry * rates.insuranceFee 
                });
            }

            if (totalGroupSkilled > 0) {
                items.push({ 
                    description: 'গ্রুপ চালান (দক্ষ)', 
                    quantity: totalGroupSkilled, 
                    rate: rates.groupChalanSkilled, 
                    total: totalGroupSkilled * rates.groupChalanSkilled 
                });
            }

            if (totalGroupUnskilled > 0) {
                items.push({ 
                    description: 'গ্রুপ চালান (অদক্ষ)', 
                    quantity: totalGroupUnskilled, 
                    rate: rates.groupChalanUnskilled, 
                    total: totalGroupUnskilled * rates.groupChalanUnskilled 
                });
            }

            const totalGroupFemale = countryAggregates.gSkilledFemale + countryAggregates.gUnskilledFemale;
            if (totalGroupFemale > 0) {
                items.push({
                    description: 'NOC Stamp',
                    quantity: totalGroupFemale,
                    rate: rates.onapottinama,
                    total: totalGroupFemale * rates.onapottinama
                });
            }

            const subTotal = items.reduce((sum, item) => sum + item.total, 0);
            grandTotal += subTotal;
            sections.push({
                title: `${countryName} - গ্রুপ কর্মী`,
                items: items.sort(customSort),
                subTotal,
                totalWorkers: totalGroupInCountry,
            });
        }
    });
    
    let commonCosts: CommonCostsBill | null = null;
    const totalAllWorkers = allAggregates.totalMale + allAggregates.totalFemale + 
                            allAggregates.totalGroupSkilledMale + allAggregates.totalGroupSkilledFemale + 
                            allAggregates.totalGroupUnskilledMale + allAggregates.totalGroupUnskilledFemale;
    
    const commonItems: BillItem[] = [];
    
    if (fileStampCount > 0) {
        commonItems.push({ 
            description: 'কমিশন', 
            quantity: fileStampCount, 
            rate: rates.commission, 
            total: fileStampCount * rates.commission 
        });

        commonItems.push({ 
            description: 'ফাইল স্ট্যাম্প', 
            quantity: fileStampCount, 
            rate: rates.fileStamp, 
            total: fileStampCount * rates.fileStamp 
        });
    }
    
    if (commonItems.length > 0) {
        const subTotal = commonItems.reduce((sum, item) => sum + item.total, 0);
        grandTotal += subTotal;
        commonCosts = {
            items: commonItems.sort(customSort),
            subTotal
        };
    }

    if (grandTotal === 0) return null;

    return { 
        sections, 
        commonCosts, 
        grandTotal,
        totalMaleWorkers: allAggregates.totalMale,
        totalFemaleWorkers: allAggregates.totalFemale,
        totalGroupWorkers: allAggregates.totalGroupSkilledMale + allAggregates.totalGroupSkilledFemale + 
                           allAggregates.totalGroupUnskilledMale + allAggregates.totalGroupUnskilledFemale,
        totalAllWorkers: totalAllWorkers,
    };
  }, [billEntries, fileStampCount, rates]);

  const handleInputChange = (setter: React.Dispatch<React.SetStateAction<number>>) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setter(value < 0 ? 0 : value);
  };
  
  const handleAddEntry = () => {
    const totalWorkersInCurrentEntry = 
      currentMaleWorkers + currentFemaleWorkers + 
      currentGroupSkilledMale + currentGroupSkilledFemale + 
      currentGroupUnskilledMale + currentGroupUnskilledFemale;

    if (totalWorkersInCurrentEntry <= 0) {
      setValidationError("অনুগ্রহ করে অন্তত একজন কর্মী সংখ্যা লিখুন।");
      return;
    }
    
    setValidationError('');
    const newEntry: BillEntry = {
      id: `${Date.now()}-${Math.random()}`,
      country: currentCountry,
      numMaleWorkers: currentMaleWorkers,
      numFemaleWorkers: currentFemaleWorkers,
      numGroupSkilledMale: currentGroupSkilledMale,
      numGroupSkilledFemale: currentGroupSkilledFemale,
      numGroupUnskilledMale: currentGroupUnskilledMale,
      numGroupUnskilledFemale: currentGroupUnskilledFemale,
    };

    setBillEntries(prev => [...prev, newEntry]);

    setCurrentMaleWorkers(0);
    setCurrentFemaleWorkers(0);
    setCurrentGroupSkilledMale(0);
    setCurrentGroupSkilledFemale(0);
    setCurrentGroupUnskilledMale(0);
    setCurrentGroupUnskilledFemale(0);
  };
  
  const handleRemoveEntry = (id: string) => {
    setBillEntries(prev => prev.filter(entry => entry.id !== id));
  };
  
  const handleResetBill = () => {
      setBillEntries([]);
      setFileStampCount(0);
  }

  const handlePrint = () => {
    if (!billData) return;
    setStartPrintOnLoad(false);
    setShowPrintModal(true);
  };
  
  const handleExportPdf = async () => {
    if (!billData) return;

    const billElement = document.querySelector('.bill-preview-item') || document.getElementById('bill-preview');
    if (!billElement) {
      setExportError('বিল উপাদান খুঁজে পাওয়া যায়নি।');
      return;
    }

    setIsExportingPdf(true);
    setExportError('');

    try {
        await Promise.all([
            loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'),
            loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js')
        ]);

        if (typeof window.jspdf === 'undefined' || typeof window.html2canvas !== 'function') {
            throw new Error("PDF লাইব্রেরি লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
        }

        const { jsPDF } = window.jspdf;
        const canvas = await window.html2canvas(billElement as HTMLElement, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/png');

        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a5'
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const canvasAspectRatio = canvasWidth / canvasHeight;

        let imgWidth = pdfWidth;
        let imgHeight = imgWidth / canvasAspectRatio;
        
        if (imgHeight > pdfHeight) {
            imgHeight = pdfHeight;
            imgWidth = imgHeight * canvasAspectRatio;
        }

        const x = (pdfWidth - imgWidth) / 2;
        const y = 0;

        const safeName = (officeDetails.name || 'Madina-Overseas').replace(/[^a-zA-Z0-9]/g, '-');
        pdf.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
        pdf.save(`${safeName}-Voucher-${date}.pdf`);
    } catch (error) {
        console.error("Error exporting PDF:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        setExportError(`PDF এক্সপোর্ট করার সময় একটি ত্রুটি হয়েছে: ${errorMessage}`);
    } finally {
        setIsExportingPdf(false);
    }
  };
  
  const containerClasses = isEmbedded 
    ? '' 
    : 'min-h-screen bg-gray-100 p-4 sm:p-6 lg:p-8';
  
  return (
    <div className={containerClasses}>
      <div className="main-app-container max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className="lg:col-span-1 print:hidden">
          <div className="bg-white p-6 rounded-xl shadow-lg space-y-5 sticky top-8">
            {/* Header info */}
            <div className="text-center pb-2 border-b border-gray-100">
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{officeDetails.name}</h1>
              <p className="text-xs font-semibold text-gray-500 mt-0.5">Govt. Reg. No: {officeDetails.rl}</p>
              <p className="text-xs text-gray-400">{officeDetails.address}</p>
              <div className="mt-2 inline-block bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs px-2.5 py-0.5 rounded-full font-medium">
                ম্যানপাওয়ার পেমেন্ট ভাউচার
              </div>
            </div>

            {/* Agency Selection Buttons & Editor */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">অফিস / এজেন্সি নির্বাচন</label>
                <button
                  type="button"
                  onClick={() => setShowAgencyEdit(!showAgencyEdit)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold underline"
                >
                  {showAgencyEdit ? 'সংক্ষিপ্ত করুন' : 'বিস্তারিত সম্পাদনা'}
                </button>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectAgency('MADINA')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold border transition text-center ${
                    selectedAgencyKey === 'MADINA'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  Madina Overseas
                  <span className="block text-[10px] opacity-80 font-normal">RL-639</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectAgency('PROGRESS')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold border transition text-center ${
                    selectedAgencyKey === 'PROGRESS'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  Progress M.M Int'l Ltd
                  <span className="block text-[10px] opacity-80 font-normal">RL-1008</span>
                </button>
              </div>

              {showAgencyEdit && (
                <div className="pt-2 mt-2 border-t border-slate-200 space-y-2 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">অফিসের নাম</label>
                    <input
                      type="text"
                      value={officeDetails.name}
                      onChange={(e) => {
                        setSelectedAgencyKey('CUSTOM');
                        setOfficeDetails(prev => ({ ...prev, name: e.target.value }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded font-semibold text-gray-900 focus:ring-1 focus:ring-indigo-500 bg-white"
                      placeholder="অফিসের নাম লিখুন"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">সরকারি রেজি নং (RL)</label>
                    <input
                      type="text"
                      value={officeDetails.rl}
                      onChange={(e) => {
                        setSelectedAgencyKey('CUSTOM');
                        setOfficeDetails(prev => ({ ...prev, rl: e.target.value }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-gray-900 focus:ring-1 focus:ring-indigo-500 bg-white"
                      placeholder="RL নং লিখুন"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">ঠিকানা</label>
                    <input
                      type="text"
                      value={officeDetails.address}
                      onChange={(e) => {
                        setSelectedAgencyKey('CUSTOM');
                        setOfficeDetails(prev => ({ ...prev, address: e.target.value }));
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-gray-900 focus:ring-1 focus:ring-indigo-500 bg-white"
                      placeholder="ঠিকানা লিখুন"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Rate Banner: Pay Order 5500 + Insurance 1000 = 6500 */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-bold text-emerald-950 text-[13px]">
                      পে-অর্ডার: ৳{rates.payOrder.toLocaleString('bn-BD')}
                    </span>
                    <span className="text-emerald-700 font-medium">+</span>
                    <span className="font-bold text-emerald-950 text-[13px]">
                      Insurance Fee: ৳{rates.insuranceFee.toLocaleString('bn-BD')}
                    </span>
                  </div>
                  <p className="text-emerald-900 font-bold text-[13px] mt-1 bg-emerald-100/70 px-2 py-0.5 rounded inline-block">
                    সর্বমোট = ৳{(rates.payOrder + rates.insuranceFee).toLocaleString('bn-BD')}/- জন প্রতি
                  </p>
                  <p className="text-emerald-700 text-[11px] mt-1">
                    (পূর্বে ৩৫০০ টাকা ছিল + ২০০০ টাকা বৃদ্ধি = ৫৫০০ টাকা, Insurance Fee = ১০০০ টাকা)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRateSettings(!showRateSettings)}
                  className="text-emerald-800 bg-white border border-emerald-300 hover:bg-emerald-100 px-2 py-1 rounded text-[11px] font-semibold transition shrink-0 ml-2"
                >
                  {showRateSettings ? 'লুকান' : 'রেট পরিবর্তন'}
                </button>
              </div>

              {showRateSettings && (
                <div className="pt-2 mt-2 border-t border-emerald-200 space-y-2 bg-white/70 p-2 rounded">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 font-medium">পে-অর্ডার (টাকা):</span>
                    <input
                      type="number"
                      value={rates.payOrder}
                      onChange={(e) => setRates(prev => ({ ...prev, payOrder: Math.max(0, Number(e.target.value) || 0) }))}
                      className="w-20 px-2 py-0.5 border border-emerald-300 rounded text-right font-bold text-emerald-900 text-xs"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 font-medium">Insurance Fee (টাকা):</span>
                    <input
                      type="number"
                      value={rates.insuranceFee}
                      onChange={(e) => setRates(prev => ({ ...prev, insuranceFee: Math.max(0, Number(e.target.value) || 0) }))}
                      className="w-20 px-2 py-0.5 border border-emerald-300 rounded text-right font-bold text-emerald-900 text-xs"
                    />
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-1 rounded">
                    <span>পে-অর্ডার + Insurance মোট:</span>
                    <span>৳{(rates.payOrder + rates.insuranceFee).toLocaleString('bn-BD')}/-</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">চালান (একক):</span>
                    <input
                      type="number"
                      value={rates.individualChalan}
                      onChange={(e) => setRates(prev => ({ ...prev, individualChalan: Math.max(0, Number(e.target.value) || 0) }))}
                      className="w-20 px-2 py-0.5 border border-gray-300 rounded text-right text-xs"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">গ্রুপ চালান (দক্ষ):</span>
                    <input
                      type="number"
                      value={rates.groupChalanSkilled}
                      onChange={(e) => setRates(prev => ({ ...prev, groupChalanSkilled: Math.max(0, Number(e.target.value) || 0) }))}
                      className="w-20 px-2 py-0.5 border border-gray-300 rounded text-right text-xs"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">গ্রুপ চালান (অদক্ষ):</span>
                    <input
                      type="number"
                      value={rates.groupChalanUnskilled}
                      onChange={(e) => setRates(prev => ({ ...prev, groupChalanUnskilled: Math.max(0, Number(e.target.value) || 0) }))}
                      className="w-20 px-2 py-0.5 border border-gray-300 rounded text-right text-xs"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">NOC Stamp:</span>
                    <input
                      type="number"
                      value={rates.onapottinama}
                      onChange={(e) => setRates(prev => ({ ...prev, onapottinama: Math.max(0, Number(e.target.value) || 0) }))}
                      className="w-20 px-2 py-0.5 border border-gray-300 rounded text-right text-xs"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">কমিশন:</span>
                    <input
                      type="number"
                      value={rates.commission}
                      onChange={(e) => setRates(prev => ({ ...prev, commission: Math.max(0, Number(e.target.value) || 0) }))}
                      className="w-20 px-2 py-0.5 border border-gray-300 rounded text-right text-xs"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">ফাইল স্ট্যাম্প:</span>
                    <input
                      type="number"
                      value={rates.fileStamp}
                      onChange={(e) => setRates(prev => ({ ...prev, fileStamp: Math.max(0, Number(e.target.value) || 0) }))}
                      className="w-20 px-2 py-0.5 border border-gray-300 rounded text-right text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setRates({
                      payOrder: COST_STRUCTURE.PAY_ORDER,
                      insuranceFee: COST_STRUCTURE.INSURANCE_FEE,
                      individualChalan: COST_STRUCTURE.INDIVIDUAL_CHALAN,
                      groupChalanSkilled: COST_STRUCTURE.GROUP_CHALAN_SKILLED,
                      groupChalanUnskilled: COST_STRUCTURE.GROUP_CHALAN_UNSKILLED,
                      onapottinama: COST_STRUCTURE.ONAPOTTINAMA,
                      commission: COST_STRUCTURE.COMMISSION,
                      fileStamp: COST_STRUCTURE.FILE_STAMP,
                    })}
                    className="text-[11px] text-gray-500 hover:text-red-600 underline pt-1 block text-right w-full"
                  >
                    ডিফল্ট রেটে রিসেট করুন (৫৫০০ + ১০০০ = ৬৫০০/-)
                  </button>
                </div>
              )}
            </div>
            
            <div className="space-y-4">
               <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">তারিখ</label>
                <input type="date" id="date" value={date} onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="border-t border-gray-200 pt-4 space-y-4">
                 <h3 className="text-lg font-medium text-gray-900">নতুন এন্ট্রি যোগ করুন</h3>
                 <div>
                    <label htmlFor="country" className="block text-sm font-medium text-gray-700 mb-1">দেশ নির্বাচন করুন</label>
                    <select id="country" value={currentCountry} onChange={(e) => setCurrentCountry(e.target.value as CountryKey)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500">
                      {Object.entries(COUNTRIES).map(([key, name]) => (<option key={key} value={key}>{name}</option>))}
                    </select>
                 </div>
                 
                 <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                   <p className="text-sm font-bold text-blue-800 mb-2">ব্যক্তিগত (Individual)</p>
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">পুরুষ</label>
                          <input type="number" value={currentMaleWorkers} onChange={handleInputChange(setCurrentMaleWorkers)} min="0" className="w-full px-3 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500" />
                      </div>
                      <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">মহিলা</label>
                          <input type="number" value={currentFemaleWorkers} onChange={handleInputChange(setCurrentFemaleWorkers)} min="0" className="w-full px-3 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500" />
                      </div>
                   </div>
                 </div>

                 <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                   <p className="text-sm font-bold text-green-800 mb-2">গ্রুপ দক্ষ (Skilled Group)</p>
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">পুরুষ</label>
                          <input type="number" value={currentGroupSkilledMale} onChange={handleInputChange(setCurrentGroupSkilledMale)} min="0" className="w-full px-3 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-green-500" />
                      </div>
                      <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">মহিলা</label>
                          <input type="number" value={currentGroupSkilledFemale} onChange={handleInputChange(setCurrentGroupSkilledFemale)} min="0" className="w-full px-3 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-green-500" />
                      </div>
                   </div>
                 </div>

                 <div className="bg-orange-50 p-3 rounded-lg border border-orange-100">
                   <p className="text-sm font-bold text-orange-800 mb-2">গ্রুপ অদক্ষ (Unskilled Group)</p>
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">পুরুষ</label>
                          <input type="number" value={currentGroupUnskilledMale} onChange={handleInputChange(setCurrentGroupUnskilledMale)} min="0" className="w-full px-3 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-orange-500" />
                      </div>
                      <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">মহিলা</label>
                          <input type="number" value={currentGroupUnskilledFemale} onChange={handleInputChange(setCurrentGroupUnskilledFemale)} min="0" className="w-full px-3 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-orange-500" />
                      </div>
                   </div>
                 </div>

                 {validationError && (
                   <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
                     {validationError}
                   </div>
                 )}

                 <button onClick={handleAddEntry} className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors duration-300 shadow-md">
                    এন্ট্রি যোগ করুন
                 </button>
              </div>

              <div className="border-t border-gray-200 pt-4 space-y-2">
                <h3 className="text-lg font-medium text-gray-900">অন্যান্য খরচ</h3>
                <div>
                  <label htmlFor="fileStampCount" className="block text-sm font-medium text-gray-700 mb-1">ফাইল স্ট্যাম্প সংখ্যা</label>
                  <input 
                    type="number" 
                    id="fileStampCount" 
                    value={fileStampCount} 
                    onChange={handleInputChange(setFileStampCount)} 
                    min="0" 
                    placeholder="ফাইলের সংখ্যা লিখুন"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" 
                  />
                </div>
              </div>

              {billEntries.length > 0 && (
                <div className="border-t border-gray-200 pt-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900">বর্তমান এন্ট্রি সমূহ</h3>
                    <button onClick={handleResetBill} className="text-xs text-red-600 hover:underline">সব মুছুন</button>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                  {billEntries.map((entry) => (
                    <div key={entry.id} className="bg-gray-50 p-3 rounded-md flex justify-between items-center text-xs border border-gray-200">
                      <div>
                        <p className="font-semibold text-gray-800">{COUNTRIES[entry.country]}</p>
                        <p className="text-gray-500">
                          ব্যক্তিগত: {entry.numMaleWorkers + entry.numFemaleWorkers} | 
                          গ্রুপ: {entry.numGroupSkilledMale + entry.numGroupSkilledFemale + entry.numGroupUnskilledMale + entry.numGroupUnskilledFemale}
                        </p>
                      </div>
                      <button onClick={() => handleRemoveEntry(entry.id)} className="text-red-500 hover:text-red-700 p-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </div>
            
            <div className="border-t border-gray-200 pt-6 space-y-3">
                 <button
                   onClick={handlePrint}
                   disabled={!billData}
                   className="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-300 shadow-lg"
                 >
                   সবগুলো প্রিন্ট/ডাউনলোড করুন
                 </button>
                {exportError && <p className="text-xs text-center text-red-600 mt-2">{exportError}</p>}
            </div>
          </div>
        </div>

        <div id="bill-container-for-print" className="lg:col-span-2">
          <div className="bill-preview-item" id="bill-preview">
            <BillComponent date={date} billData={billData} officeDetails={officeDetails} />
          </div>
        </div>
      </div>
      {showPrintModal && billData && (
        <PrintPreviewModal
          onClose={() => {
            setShowPrintModal(false);
            setStartPrintOnLoad(false);
          }}
          date={date}
          billData={billData}
          printOnLoad={startPrintOnLoad}
          officeDetails={officeDetails}
        />
      )}
    </div>
  );
};

export default App;
