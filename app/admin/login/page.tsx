import type { Metadata } from 'next';
import LoginForm from '@/components/auth/LoginForm';

export const metadata: Metadata = { title: 'Pharmacy login' };

export default function AdminLoginPage() {
  return <LoginForm portal="owner" />;
}
