
export interface BillItem {
  description: string;
  quantity: number;
  rate: number;
  total: number;
}

export interface BillSectionData {
  title: string;
  items: BillItem[];
  subTotal: number;
  totalWorkers: number;
  totalGroupMale?: number;
  totalGroupFemale?: number;
}

export interface CommonCostsBill {
  items: BillItem[];
  subTotal: number;
}

export interface BillData {
  sections: BillSectionData[];
  commonCosts: CommonCostsBill | null;
  grandTotal: number;
  totalMaleWorkers: number;
  totalFemaleWorkers: number;
  totalGroupWorkers: number;
  totalAllWorkers: number;
}

export interface BillEntry {
  id: string;
  country: 'MALAYSIA' | 'SAUDI_ARABIA' | 'UAE';
  numMaleWorkers: number;
  numFemaleWorkers: number;
  numGroupSkilledMale: number;
  numGroupSkilledFemale: number;
  numGroupUnskilledMale: number;
  numGroupUnskilledFemale: number;
}