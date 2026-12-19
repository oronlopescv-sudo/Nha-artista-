import { AuthShell, ResetPasswordForm } from '@/components/auth-forms';

export const metadata = { title: 'Repor passe' };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <AuthShell title="Escolhe a nova passe">
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
