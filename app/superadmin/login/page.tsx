import type { Metadata } from 'next';
import LoginForm from '@/components/auth/LoginForm';

export const metadata: Metadata = { title: 'Super admin login', robots: { index: false, follow: false } };

export default function SuperAdminLoginPage() {
  return <LoginForm portal="superadmin" />;
}
