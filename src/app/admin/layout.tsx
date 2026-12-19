import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/entrar?next=%2Fadmin');
  if (user.role !== 'admin') redirect('/');
  return <>{children}</>;
}
