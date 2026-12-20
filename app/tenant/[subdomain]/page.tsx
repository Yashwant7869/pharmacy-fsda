import TenantClientPage from './TenantClientPage';

export const runtime = 'edge';

interface TenantPageProps {
  params: Promise<{ subdomain: string }>;
}

export async function generateMetadata({ params }: TenantPageProps) {
  const { subdomain } = await params;
  return {
    title: `${subdomain} - UP FSDA Compliance`,
    description: 'Pharmacy compliance verification page',
  };
}

export default async function TenantPage({ params }: TenantPageProps) {
  const { subdomain } = await params;
  return <TenantClientPage subdomain={subdomain} />;
}
