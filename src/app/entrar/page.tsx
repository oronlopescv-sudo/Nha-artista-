import { Suspense } from 'react';
import { AuthShell, LoginForm } from '@/components/auth-forms';

export const metadata = { title: 'Entrar' };

export default function EntrarPage() {
  return (
    <AuthShell title="Entrar">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
