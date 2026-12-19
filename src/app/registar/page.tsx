import { Suspense } from 'react';
import { AuthShell, RegisterFanForm } from '@/components/auth-forms';

export const metadata = { title: 'Registar' };

export default function RegistarPage() {
  return (
    <AuthShell title="Criar conta de fã">
      <Suspense>
        <RegisterFanForm />
      </Suspense>
    </AuthShell>
  );
}
