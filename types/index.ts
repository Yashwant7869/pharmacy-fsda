export type Language = 'en' | 'hi';

export type StockStatus = 'In Stock' | 'Out of Stock';

export interface Pharmacy {
  id: number;
  name: string;
  subdomain: string;
  custom_domain: string | null;
  // Drug licence & premises
  drug_license_no: string;
  license_form_type: string; // legacy single form; license_forms is authoritative
  license_forms: string | null; // comma-separated, e.g. "20,21"
  license_issue_date: string | null;
  license_expiry_date: string | null;
  license_holder_name: string;
  proprietor_name: string | null;
  proprietor_designation: string | null;
  address: string;
  licensed_premises_type: string;
  // Pharmacist
  pharmacist_name: string;
  pharmacist_qualification: string | null;
  pharmacist_reg_no: string;
  pharmacist_council: string | null;
  pharmacist_photo_url: string | null;
  pharmacist_duty_start: string | null;
  pharmacist_duty_end: string | null;
  pharmacist_duty_days: string | null;
  // Operations
  is_hospital: number;
  import_preset: string | null;
  last_stock_updated_at: string | null;
  status: 'active' | 'paused';
  plan: 'subdomain' | 'dedicated';
  created_at: string;
}

/** What anyone can see on a pharmacy's public page. */
export type PublicPharmacy = Omit<Pharmacy, 'import_preset' | 'plan' | 'created_at' | 'license_form_type'>;

export interface MedicineStock {
  id: number;
  brand_name: string;
  generic_name: string | null;
  generic_salt: string | null;
  manufacturer: string;
  stock_status: StockStatus;
  quantity: number | null;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  updated_at: string;
}

/** Stock fields shown publicly. Prices and generics only for hospital pharmacies; never quantities. */
export type PublicStockItem = Pick<MedicineStock, 'id' | 'brand_name' | 'manufacturer' | 'stock_status'> &
  Partial<Pick<MedicineStock, 'generic_name' | 'generic_salt' | 'mrp' | 'ptr' | 'ptc'>>;

export interface StockInput {
  brand_name: string;
  manufacturer: string;
  generic_name: string | null;
  generic_salt: string | null;
  stock_status: StockStatus;
  quantity: number | null;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SessionInfo {
  id: number;
  email: string | null;
  phone: string | null;
  role: 'owner' | 'superadmin';
  mustChangePassword: boolean;
}

export interface OwnerMe {
  user: SessionInfo;
  pharmacy: Pharmacy;
  publicUrl: string | null;
  stats: { total: number; inStock: number; outOfStock: number };
}

export interface AdminPharmacyRow extends Pharmacy {
  owner_email: string | null;
  owner_phone: string | null;
  public_url: string | null;
}
