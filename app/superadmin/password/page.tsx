import type { Metadata } from 'next';
import PasswordForm from '@/components/auth/PasswordForm';

export const metadata: Metadata = { title: 'Change password', robots: { index: false, follow: false } };

export default function SuperAdminPasswordPage() {
  return <PasswordForm portal="superadmin" />;
}
