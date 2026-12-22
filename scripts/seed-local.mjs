#!/usr/bin/env node
/**
 * Demo data for local development only (never for a real database):
 *   npm run db:migrate:local && npm run db:seed:local
 */
import { parseArgs } from 'node:util';
import { hashPassword, runSql, sql } from './lib.mjs';

const { values } = parseArgs({ options: { 'persist-to': { type: 'string' } } });

export const DEMO = {
  superadmin: { email: 'admin@demo.test', password: 'Demo-Admin-2026' },
  retail: { phone: '9000000001', password: 'Demo-Owner-2026', subdomain: 'demo-medical' },
  hospital: { phone: '9000000002', password: 'Demo-Owner-2026', subdomain: 'demo-hospital' },
};

const today = new Date().toISOString().slice(0, 10);
const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const pharmacies = [
  {
    name: 'Demo Medical Store (नमूना)',
    subdomain: DEMO.retail.subdomain,
    drug_license_no: 'DEMO-20-0001, DEMO-21-0001',
    license_forms: '20,21',
    license_form_type: '20',
    license_issue_date: '2024-04-01',
    license_expiry_date: inDays(700),
    license_holder_name: 'Demo Holder',
    proprietor_name: 'Demo Proprietor',
    address: '12 Sample Road, Hazratganj, Lucknow, Uttar Pradesh 226001',
    licensed_premises_type: 'Retail',
    pharmacist_name: 'Demo Pharmacist',
    pharmacist_qualification: 'B.Pharm',
    pharmacist_reg_no: 'DEMO-UP-12345',
    is_hospital: 0,
  },
  {
    name: 'Demo City Hospital Pharmacy',
    subdomain: DEMO.hospital.subdomain,
    drug_license_no: 'DEMO-21-0002',
    license_forms: '21',
    license_form_type: '21',
    license_issue_date: '2025-01-15',
    license_expiry_date: inDays(400),
    license_holder_name: 'Demo City Hospital Pvt Ltd',
    proprietor_name: null,
    address: '1 Example Marg, Civil Lines, Kanpur, Uttar Pradesh 208001',
    licensed_premises_type: 'Hospital',
    pharmacist_name: 'Demo Hospital Pharmacist',
    pharmacist_qualification: 'D.Pharm',
    pharmacist_reg_no: 'DEMO-UP-67890',
    is_hospital: 1,
  },
];

const medicines = [
  ['Dolo 650', 'Paracetamol', 'Paracetamol 650mg', 'Micro Labs', 120, 30.0, 25.5, 30.0],
  ['Augmentin 625', 'Amoxicillin + Clavulanate', 'Amox 500mg + Clav 125mg', 'GSK', 40, 201.5, 170.0, 201.5],
  ['Azithral 500', 'Azithromycin', 'Azithromycin 500mg', 'Alembic', 0, 119.5, 101.0, 119.5],
  ['Pan 40', 'Pantoprazole', 'Pantoprazole 40mg', 'Alkem', 75, 155.0, 132.0, 155.0],
  ['Cetzine', 'Cetirizine', 'Cetirizine 10mg', "Dr. Reddy's", 200, 18.0, 15.0, 18.0],
];

const statements = ['PRAGMA foreign_keys = ON'];
const demoSubdomains = pharmacies.map((p) => sql(p.subdomain)).join(', ');
statements.push(
  `DELETE FROM users WHERE pharmacy_id IN (SELECT id FROM pharmacies WHERE subdomain IN (${demoSubdomains}))`,
  `DELETE FROM users WHERE email = ${sql(DEMO.superadmin.email)}`,
  `DELETE FROM users WHERE phone IN (${sql(DEMO.retail.phone)}, ${sql(DEMO.hospital.phone)})`,
  `DELETE FROM pharmacies WHERE subdomain IN (${demoSubdomains})`,
  `INSERT INTO users (email, password_hash, role) VALUES (${sql(DEMO.superadmin.email)}, ${sql(hashPassword(DEMO.superadmin.password))}, 'superadmin')`,
);

for (const pharmacy of pharmacies) {
  const columns = Object.keys(pharmacy);
  const id = `(SELECT id FROM pharmacies WHERE subdomain = ${sql(pharmacy.subdomain)})`;
  const owner = pharmacy.is_hospital ? DEMO.hospital : DEMO.retail;
  statements.push(
    `INSERT INTO pharmacies (${columns.join(', ')}, last_stock_updated_at) VALUES (${columns.map((c) => sql(pharmacy[c])).join(', ')}, datetime('now'))`,
    `INSERT INTO users (pharmacy_id, phone, password_hash, role) VALUES (${id}, ${sql(owner.phone)}, ${sql(hashPassword(owner.password))}, 'owner')`,
    ...medicines.map(
      ([brand, generic, salt, maker, quantity, mrp, ptr, ptc]) =>
        `INSERT INTO medicines_stock (pharmacy_id, brand_name, generic_name, generic_salt, manufacturer, quantity, stock_status, mrp, ptr, ptc)
         VALUES (${id}, ${sql(brand)}, ${sql(generic)}, ${sql(salt)}, ${sql(maker)}, ${quantity}, ${sql(quantity ? 'In Stock' : 'Out of Stock')}, ${mrp}, ${ptr}, ${ptc})`,
    ),
  );
}

runSql(`${statements.join(';\n')};`, { persistTo: values['persist-to'] });

console.log(`\nDemo data loaded (${today}), local database only:`);
console.log(`  Super admin  /superadmin/login  ${DEMO.superadmin.email} / ${DEMO.superadmin.password}`);
console.log(`  Retail       /admin/login       ${DEMO.retail.phone} / ${DEMO.retail.password}   page: /tenant/${DEMO.retail.subdomain}`);
console.log(`  Hospital     /admin/login       ${DEMO.hospital.phone} / ${DEMO.hospital.password}   page: /tenant/${DEMO.hospital.subdomain}\n`);
