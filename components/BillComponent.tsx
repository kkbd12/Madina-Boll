import React from 'react';
import { OFFICE_DETAILS, OfficeInfo } from '../constants';
import type { BillData } from '../types';

interface BillComponentProps {
  date: string;
  billData: BillData | null;
  officeDetails?: OfficeInfo;
}

const units = ["", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়"];
const tensMap: { [key: number]: string } = {
    10: "দশ", 11: "এগার", 12: "বার", 13: "তের", 14: "চৌদ্দ", 15: "পনের", 16: "ষোল", 17: "সতের", 18: "আঠার", 19: "উনিশ",
    20: "বিশ", 21: "একুশ", 22: "বাইশ", 23: "তেইশ", 24: "চব্বিশ", 25: "পঁচিশ", 26: "ছাব্বিশ", 27: "সাতাশ", 28: "আঠাশ", 29: "উনত্রিশ",
    30: "ত্রিশ", 31: "একত্রিশ", 32: "বত্রিশ", 33: "তেত্রিশ", 34: "চৌত্রিশ", 35: "পঁয়ত্রিশ", 36: "ছত্রিশ", 37: "সাঁইত্রিশ", 38: "আটত্রিশ", 39: "উনচল্লিশ",
    40: "চল্লিশ", 41: "একচল্লিশ", 42: "বিয়াল্লিশ", 43: "তেতাল্লিশ", 44: "চুয়াল্লিশ", 45: "পঁয়তাল্লিশ", 46: "ছেচল্লিশ", 47: "সাতচল্লিশ", 48: "আটচল্লিশ", 49: "উনপঞ্চাশ",
    50: "পঞ্চাশ", 51: "একান্ন", 52: "বায়ান্ন", 53: "তিপ্পান্ন", 54: "চুয়ান্ন", 55: "পঞ্চান্ন", 56: "ছাপ্পান্ন", 57: "সাতান্ন", 58: "আটান্ন", 59: "উনষাট",
    60: "ষাট", 61: "একষট্টি", 62: "বাষট্টি", 63: "তেষট্টি", 64: "চৌষট্টি", 65: "পঁয়ষট্টি", 66: "ছেষট্টি", 67: "সাতষট্টি", 68: "আটষট্টি", 69: "উনসত্তর",
    70: "সত্তর", 71: "একাত্তর", 72: "বাহাত্তর", 73: "তিয়াত্তর", 74: "চুয়াত্তর", 75: "পঁচাত্তর", 76: "ছিয়াত্তর", 77: "সাতাত্তর", 78: "আটাত্তর", 79: "উনআশি",
    80: "আশি", 81: "একাশি", 82: "বিরাশি", 83: "তিরাশি", 84: "চুরাশি", 85: "পঁচাশি", 86: "ছিয়াশি", 87: "সাতাশি", 88: "অষ্টাশি", 89: "উননব্বই",
    90: "নব্বই", 91: "একানব্বই", 92: "বিরানব্বই", 93: "তিরানব্বই", 94: "চুরানব্বই", 95: "পঁচানব্বই", 96: "ছিয়ানব্বই", 97: "সাতানব্বই", 98: "আটানব্বই", 99: "নিরানব্বই"
};

const convertGroup = (num: number): string => {
    let result = "";
    const hundred = Math.floor(num / 100);
    const tenUnit = num % 100;
    if (hundred > 0) {
        result += units[hundred] + " শত";
    }
    if (tenUnit > 0) {
        if (hundred > 0) result += " ";
        if (tenUnit < 10) {
            result += units[tenUnit];
        } else {
             result += tensMap[tenUnit] || '';
        }
    }
    return result;
};


const numberToBengaliWords = (num: number): string => {
    if (num === 0) return "শূন্য টাকা মাত্র";
    if (!num) return "";

    const crore = Math.floor(num / 10000000);
    const lakh = Math.floor((num % 10000000) / 100000);
    const thousand = Math.floor((num % 100000) / 1000);
    const remainder = num % 1000;

    let result = "";
    if (crore > 0) {
        result += convertGroup(crore) + " কোটি ";
    }
    if (lakh > 0) {
        result += convertGroup(lakh) + " লক্ষ ";
    }
    if (thousand > 0) {
        result += convertGroup(thousand) + " হাজার ";
    }
    if (remainder > 0) {
        result += convertGroup(remainder);
    }

    const finalResult = result.trim();
    return finalResult + " টাকা মাত্র";
};


export const BillComponent: React.FC<BillComponentProps> = ({ date, billData, officeDetails }) => {
  const office = officeDetails || {
    name: OFFICE_DETAILS.NAME,
    rl: OFFICE_DETAILS.RL,
    address: OFFICE_DETAILS.ADDRESS,
  };

  const formattedDate = new Date(date).toLocaleDateString('bn-BD', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const totalWorkers = billData ? billData.totalAllWorkers : 0;
  
  const workerBreakdown = [
    billData && billData.totalMaleWorkers > 0 && `পুরুষ: ${billData.totalMaleWorkers.toLocaleString('bn-BD')}`,
    billData && billData.totalFemaleWorkers > 0 && `মহিলা: ${billData.totalFemaleWorkers.toLocaleString('bn-BD')}`,
    billData && billData.totalGroupWorkers > 0 && `গ্রুপ: ${billData.totalGroupWorkers.toLocaleString('bn-BD')}`
  ].filter(Boolean).join(', ');

  return (
    <div className="a5-paper p-[10mm] border border-gray-200 box-border bg-white flex flex-col justify-between shadow-none print:shadow-none">
      <div className="w-full">
        {/* Header */}
        <div className="text-center border-b-2 border-gray-800 pb-3 mb-4">
          <h1 className="text-2xl font-bold text-gray-900 uppercase tracking-wide leading-none mb-1">{office.name}</h1>
          <p className="text-[10pt] font-semibold text-gray-700 leading-tight">
            Govt. Reg. No: {office.rl}
          </p>
          <p className="text-[9pt] text-gray-600 leading-tight mt-0.5">
            {office.address}
          </p>
          <div className="mt-3">
            <span className="inline-block bg-gray-100 border border-gray-800 text-gray-900 px-6 py-1 rounded font-bold text-[11pt] uppercase tracking-wider">
              ম্যানপাওয়ার খরচ বিবরন
            </span>
          </div>
        </div>

        {/* Bill Metadata */}
        <div className="flex justify-between items-end text-[10pt] mb-3">
          <div className="space-y-1">
            <p className="flex items-center">
              <span className="font-bold mr-1">মোট কর্মী:</span>
              <span className="border-b border-gray-400 px-2 min-w-[60px] text-center">{totalWorkers > 0 ? totalWorkers.toLocaleString('bn-BD') : '....'} জন</span>
            </p>
            {totalWorkers > 0 && (
              <p className="text-[8pt] text-gray-500 italic">({workerBreakdown})</p>
            )}
          </div>
          <div className="text-right space-y-1">
             <p className="flex items-center justify-end">
                <span className="font-bold mr-1">ভাউচার নং:</span>
                <span className="border-b border-gray-400 px-2 min-w-[80px]">..........</span>
            </p>
            <p className="flex items-center justify-end">
              <span className="font-bold mr-1">তারিখ:</span>
              <span className="border-b border-gray-400 px-2">{formattedDate}</span>
            </p>
          </div>
        </div>

        {/* Table Content */}
        <div className="w-full">
          <table className="w-full text-left border-collapse border border-gray-800 text-[10pt]">
            <thead>
              <tr className="bg-gray-100 border-b border-gray-800">
                <th className="p-2 border-r border-gray-800 font-bold text-gray-900">বিবরণ (Description)</th>
                <th className="p-2 border-r border-gray-800 font-bold text-gray-900 text-center w-16">পরিমাণ</th>
                <th className="p-2 border-r border-gray-800 font-bold text-gray-900 text-right w-20">দর</th>
                <th className="p-2 font-bold text-gray-900 text-right w-24">মোট টাকা</th>
              </tr>
            </thead>
            <tbody>
              {billData ? (
                <>
                  {billData.sections.map((section, sIdx) => (
                    <React.Fragment key={sIdx}>
                      <tr className="bg-gray-50 border-b border-gray-400">
                        <td colSpan={4} className="p-1.5 font-bold text-gray-800 px-2 text-[9.5pt]">
                          {section.title}
                        </td>
                      </tr>
                      {section.items.map((item, iIdx) => (
                        <tr key={iIdx} className="border-b border-gray-300">
                          <td className="p-1.5 px-3 border-r border-gray-300">{item.description}</td>
                          <td className="p-1.5 border-r border-gray-300 text-center">{item.quantity.toLocaleString('bn-BD')}</td>
                          <td className="p-1.5 border-r border-gray-300 text-right">{item.rate.toLocaleString('bn-BD')}</td>
                          <td className="p-1.5 text-right font-semibold">{item.total.toLocaleString('bn-BD')}</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}

                  {billData.commonCosts && (
                    <>
                      <tr className="bg-gray-50 border-b border-gray-400">
                        <td colSpan={4} className="p-1.5 font-bold text-gray-800 px-2 text-[9.5pt]">অন্যান্য খরচ</td>
                      </tr>
                      {billData.commonCosts.items.map((item, iIdx) => (
                        <tr key={iIdx} className="border-b border-gray-300">
                          <td className="p-1.5 px-3 border-r border-gray-300">{item.description}</td>
                          <td className="p-1.5 border-r border-gray-300 text-center">{item.quantity.toLocaleString('bn-BD')}</td>
                          <td className="p-1.5 border-r border-gray-300 text-right">{item.rate.toLocaleString('bn-BD')}</td>
                          <td className="p-1.5 text-right font-semibold">{item.total.toLocaleString('bn-BD')}</td>
                        </tr>
                      ))}
                    </>
                  )}
                </>
              ) : (
                <tr><td colSpan={4} className="p-10 text-center text-gray-400 italic">No Data</td></tr>
              )}
            </tbody>
            {billData && (
              <tfoot>
                <tr className="bg-gray-100 border-t-2 border-gray-800 font-bold">
                  <td colSpan={3} className="p-2 text-right border-r border-gray-800 text-[11pt]">সর্বমোট (Total):</td>
                  <td className="p-2 text-right text-[11pt]">{billData.grandTotal.toLocaleString('bn-BD')}/-</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Amount in words */}
        {billData && (
          <div className="mt-4 p-2 bg-gray-50 border border-gray-300 rounded text-[10pt]">
            <p><span className="font-bold">কথায় (In Words):</span> <span className="italic">{numberToBengaliWords(billData.grandTotal)}</span></p>
          </div>
        )}
      </div>

      {/* Signature Area */}
      <div className="flex justify-between items-end pb-4 px-2">
        <div className="text-center w-32">
          <div className="border-t border-gray-800 pt-1">
            <p className="text-[9pt] font-bold">প্রস্তুতকারী</p>
          </div>
        </div>
        <div className="text-center w-32">
          <div className="border-t border-gray-800 pt-1">
            <p className="text-[9pt] font-bold">হিসাবরক্ষক</p>
          </div>
        </div>
        <div className="text-center w-32">
          <div className="border-t border-gray-800 pt-1">
            <p className="text-[9pt] font-bold">অনুমোদনকারী</p>
          </div>
        </div>
      </div>
    </div>
  );
};