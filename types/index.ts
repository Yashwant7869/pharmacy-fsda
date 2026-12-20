export interface Pharmacy {
  id: number;
  name: string;
  subdomain: string;
  custom_domain: string | null;
  // Drug Licence & Premises (Compliance #2)
  drug_license_no: string;
  license_form_type: '20' | '21' | '20B' | '21B';
  license_issue_date: string | null;
  license_expiry_date: string | null;
  license_holder_name: string;
  proprietor_name: string | null;
  proprietor_designation: string;
  address: string;
  licensed_premises_type: 'Retail' | 'Wholesale' | 'Hospital' | 'Dispensing';
  // Pharmacist Credentials (Compliance #3)
  pharmacist_name: string;
  pharmacist_qualification: string | null;
  pharmacist_reg_no: string;
  pharmacist_council: string;
  pharmacist_photo_url: string | null;
  pharmacist_duty_start: string;
  pharmacist_duty_end: string;
  pharmacist_duty_days: string;
  // Assets
  logo_url: string | null;
  // Operations
  is_hospital: number;
  import_preset: string | null;
  last_stock_updated_at: string | null;
  status: 'active' | 'paused';
  plan: 'subdomain' | 'dedicated';
  compliance_verified: number;
  created_at: string;
}

export interface MedicineStock {
  id: number;
  pharmacy_id: number;
  brand_name: string;
  generic_name: string | null;
  generic_salt: string | null;
  manufacturer: string;
  stock_status: 'In Stock' | 'Out of Stock';
  quantity: number;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  updated_at: string;
}

export interface User {
  id: number;
  pharmacy_id: number | null;
  email: string | null;
  phone: string | null;
  password_hash: string;
  role: 'owner' | 'superadmin';
  created_at: string;
}

export interface JWTPayload {
  userId: number;
  pharmacyId: number | null;
  role: 'owner' | 'superadmin';
  email?: string;
  phone?: string;
}

export type Language = 'en' | 'hi';

export interface Translations {
  [key: string]: {
    en: string;
    hi: string;
  };
}

export interface ImportPreset {
  brandName: string;
  genericName: string;
  genericSalt: string;
  manufacturer: string;
  quantity: string;
  mrp: string;
  ptr: string;
  ptc: string;
  stockStatus: string;
}

export interface StockImportRow {
  brand_name: string;
  generic_name?: string;
  generic_salt?: string;
  manufacturer: string;
  quantity?: number;
  mrp?: number;
  ptr?: number;
  ptc?: number;
  stock_status?: 'In Stock' | 'Out of Stock';
}
