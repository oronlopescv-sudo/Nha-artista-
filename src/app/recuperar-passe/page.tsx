import { AuthShell, ForgotPasswordForm } from '@/components/auth-forms';

export const metadata = { title: 'Repor passe' };

export default function RecuperarPassePage() {
  return (
    <AuthShell title="Repor a passe">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
