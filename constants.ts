export const COUNTRIES = {
  MALAYSIA: 'মালয়েশিয়া',
  SAUDI_ARABIA: 'সৌদি আরব',
  UAE: 'সংযুক্ত আরব আমিরাত',
} as const;

export type CountryKey = keyof typeof COUNTRIES;

export const COST_STRUCTURE = {
  // Per worker costs
  PAY_ORDER: 5500, // পূর্বে ৩৫০০ টাকা ছিল, ২০০০ টাকা বৃদ্ধি পেয়ে ৫৫০০ টাকা
  INSURANCE_FEE: 1000, // Insurance Fee = ১০০০ টাকা (মোট পে-অর্ডার + ইন্স্যুরেন্স = ৬৫০০ টাকা)
  COMMISSION: 115,
  
  // Chalan costs by type
  INDIVIDUAL_CHALAN: 500, // For Male and Female
  GROUP_CHALAN_SKILLED: 1200, // দক্ষ
  GROUP_CHALAN_UNSKILLED: 800, // অদক্ষ
  
  // Other costs
  ONAPOTTINAMA: 300, // For Female workers only
  FILE_STAMP: 300,
};

export interface OfficeInfo {
  name: string;
  rl: string;
  address: string;
}

export const AGENCY_PRESETS: Record<'MADINA' | 'PROGRESS', OfficeInfo> = {
  MADINA: {
    name: 'Madina Overseas',
    rl: 'RL-639',
    address: '48, Nayapalton (7th floor), Dhaka-1000',
  },
  PROGRESS: {
    name: "Progress M.M Int'l Ltd",
    rl: 'RL-1008',
    address: '48, Nayapalton (7th floor), Dhaka-1000',
  },
};

export const OFFICE_DETAILS = {
  NAME: AGENCY_PRESETS.MADINA.name,
  RL: AGENCY_PRESETS.MADINA.rl,
  ADDRESS: AGENCY_PRESETS.MADINA.address,
};