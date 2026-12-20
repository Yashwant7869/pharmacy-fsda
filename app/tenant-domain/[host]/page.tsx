import TenantDomainClientPage from './TenantDomainClientPage';

export const runtime = 'edge';

interface TenantDomainPageProps {
  params: Promise<{ host: string }>;
}

export async function generateMetadata({ params }: TenantDomainPageProps) {
  const { host } = await params;
  return {
    title: `UP FSDA Compliance - ${host}`,
    description: 'Pharmacy compliance verification page',
  };
}

export default async function TenantDomainPage({ params }: TenantDomainPageProps) {
  const { host } = await params;
  return <TenantDomainClientPage host={host} />;
}
