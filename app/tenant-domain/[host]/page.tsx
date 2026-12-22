import type { Metadata } from 'next';
import PharmacyPublicPage from '@/components/pharmacy/PharmacyPublicPage';

export const metadata: Metadata = {
  title: { absolute: 'Pharmacy information' },
  description: 'Drug licence, registered pharmacist and medicine stock details published by this pharmacy.',
};

export default async function TenantDomainPage({ params }: { params: Promise<{ host: string }> }) {
  const { host } = await params;
  return <PharmacyPublicPage lookup={{ domain: host }} />;
}
