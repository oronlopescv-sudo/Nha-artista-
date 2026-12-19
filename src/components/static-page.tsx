import { getSetting } from '@/lib/settings';
import { PageTitle } from '@/components/ui';

export const DEFAULT_SOBRE = `A Nhá Artista existe para aproximar artistas e fãs.

Aqui os artistas publicam o seu trabalho — músicas, vídeos e experiências exclusivas como chamadas de vídeo personalizadas, mensagens em vídeo e encontros. Os fãs descobrem talentos, ouvem música no próprio site e reservam experiências diretamente com o artista.

Cada reserva é protegida: o pagamento fica na plataforma e o artista recebe o seu valor após a experiência estar concluída. Avisamos em cada passo — nova reserva, confirmação, pagamento e avaliação.

A plataforma é feita para a cena lusófona: Cabo Verde, Portugal e todas as ilhas onde a música é de casa.`;

export const DEFAULT_AJUDA = `Como funciona?

1. Descobrir — navega o catálogo de artistas, filtra por categoria e país, ouve as músicas e vê os vídeos.
2. Reservar — escolhe uma experiência num perfil de artista (chamada de vídeo, vídeo personalizado, encontro…), escolhe a data quando aplicável e confirma.
3. Pagar — com pagamento seguro online ou por transferência, sempre confirmado pela equipa antes da reserva ficar paga.
4. Viver a experiência — o artista confirma e, no dia, acontece. Depois deves avaliar para ajudar outros fãs.

Sou artista. Como entro?
Regista-te no separador «Registar como artista». Depois de a equipa aprovar o perfil, publishes músicas, vídeos, experiências e a tua disponibilidade no painel.

São seguros os pagamentos?
Sim. O dinheiro passa pela plataforma: o fã paga, a plataforma retém a comissão definida pelo administrador e o artista recebe o restante por transferência.

Não encontrei o que procurava.
Escreve-nos pelo email dos contactos (no rodapé) ou fala com o teu artista através da reserva.`;

export const DEFAULT_TERMOS = `Termos e condições — Nhá Artista

1. Usar a plataforma significa aceitar estes termos.
2. Cada utilizador é responsável pelos conteúdos que publica (fotografias, músicas, vídeos, textos). Conteúdo que não te pertença não podes publicar.
3. As reservas são contratos entre fã e artista: a plataforma cobra a comissão, guarda o dinheiro e processa os reembolsos quando o artista recusa ou cancela.
4. Comportamentos abusivos — falsas reservas, conteúdo ofensivo, tentativa de pagamento fora da plataforma — levam à suspensão da conta.
5. Os artistas mantêm a propriedade do seu trabalho e autorizam a plataforma a mostrar no site.
6. Podemos alterar estes termos; a versão mais recente fica sempre nesta página.`;

export const DEFAULT_PRIVACIDADE = `Que dados guardamos?
— Conta: nome, email, passe (encriptada).
— Reservas: nome e contacto que o fã escreve, notas para o artista.
— Conteúdos que publicas: músicas, vídeos, fotografias, biografia.
— Notificações e histórico de pagamentos por segurança de contas.

Para que servem?
— Fazer o site funcionar (reservas, pagamentos, o palco de descoberta).
— Notificar os passos das reservas.
— Combater abusos e denúncias.

A longo prazo:
— Não vendemos dados. Nunca.
— Podes pedir apagar a tua conta pelo email dos contactos; as questões fiscais das transações ficam retidas pelo tempo legal.

Cookies: usamos o necessário para manter a sessão iniciada.`;

export default async function StaticPage({
  title,
  settingKey,
  fallback,
  sub,
}: {
  title: string;
  settingKey: 'page_sobre' | 'page_ajuda' | 'page_termos' | 'page_privacidade';
  fallback: string;
  sub?: string;
}) {
  let body = '';
  try {
    body = await getSetting(settingKey, '');
  } catch {
    body = '';
  }
  if (!body.trim()) body = fallback;

  return (
    <main className="wrap section" style={{ minHeight: '60vh' }}>
      <PageTitle title={title} sub={sub} />
      <article className="prose">
        {body.split(/\n{2,}|\r\n\r\n/).map((para, i) => (
          <p key={i} style={{ whiteSpace: 'pre-line' }}>{para}</p>
        ))}
      </article>
    </main>
  );
}
