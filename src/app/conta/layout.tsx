import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';

export default async function ContaLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/entrar?next=%2Fconta');
  return <>{children}</>;
}
