import type { Metadata } from 'next';
import PharmacyPublicPage from '@/components/pharmacy/PharmacyPublicPage';

export const metadata: Metadata = {
  title: { absolute: 'Pharmacy information' },
  description: 'Drug licence, registered pharmacist and medicine stock details published by this pharmacy.',
};

export default async function TenantPage({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <PharmacyPublicPage lookup={{ subdomain }} />;
}
