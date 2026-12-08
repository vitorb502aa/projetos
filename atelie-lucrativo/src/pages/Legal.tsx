import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { SUPPORT_EMAIL } from "@/lib/supabase";
import { formatDate } from "@/lib/dates";
import { useAuth } from "@/hooks/auth";

const NAME = (import.meta.env.VITE_LEGAL_NAME as string | undefined) || "";
const DOC = (import.meta.env.VITE_LEGAL_DOCUMENT as string | undefined) || "";
const UPDATED = (import.meta.env.VITE_LEGAL_UPDATED_AT as string | undefined) || "";

function Missing({ what }: { what: string }) {
  return <mark className="rounded bg-amber-mist px-1 font-bold text-amber">[{what} não configurado]</mark>;
}

export default function Legal({ doc }: { doc: "termos" | "privacidade" }) {
  const { session } = useAuth();
  const responsible = NAME ? <>{NAME}{DOC ? `, ${DOC}` : ""}</> : <Missing what="nome da responsável pelo app" />;
  const contact = SUPPORT_EMAIL ? <a className="font-bold text-rose-deep underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> : <Missing what="e-mail de contato" />;
  const configured = !!(NAME && SUPPORT_EMAIL);
  return (
    <div className="min-h-screen bg-linen">
      <header className="border-b border-line bg-white/80"><div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3"><Logo /><Link to={session ? "/perfil" : "/entrar"} className="inline-flex min-h-[44px] items-center font-bold text-rose-deep">‹ Voltar</Link></div></header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <article className="card space-y-4 p-5 text-[15px] leading-relaxed sm:p-8 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-extrabold">
          <h1 className="text-2xl font-extrabold">{doc === "termos" ? "Termos de uso" : "Política de privacidade"}</h1>
          <p className="text-sm text-muted">{UPDATED ? `Última atualização: ${formatDate(UPDATED)}` : "Data de atualização não configurada."}</p>
          {!configured && <p role="note" className="rounded-xl bg-amber-mist px-3 py-2 text-sm font-semibold text-amber">Modelo de texto. A responsável pelo app precisa preencher os dados de identificação e contato e revisar o conteúdo com assessoria jurídica antes da venda.</p>}
          {doc === "termos" ? (
            <>
              <h2>1. Sobre o serviço</h2>
              <p>O Ateliê Lucrativo é um aplicativo de organização para artesãs: cálculo de preços, encomendas, orçamentos, catálogo, controle financeiro gerencial e ferramentas de divulgação. O serviço é oferecido por {responsible}.</p>
              <h2>2. Acesso</h2>
              <p>O acesso é liberado para o e-mail usado na compra confirmada pela plataforma de pagamento, ou liberado manualmente pela administração. Criar uma conta, por si só, não libera o acesso. Em caso de reembolso ou contestação da compra, o acesso ligado àquela compra pode ser suspenso.</p>
              <h2>3. Sua conta</h2>
              <p>Você é responsável por manter sua senha em segurança e pelas informações que cadastra. Não compartilhe sua conta com outras pessoas.</p>
              <h2>4. Uso adequado</h2>
              <p>Não é permitido usar o app para atividades ilegais, publicar no catálogo conteúdo de terceiros sem autorização, personagens protegidos por direitos autorais sem licença, ou tentar acessar dados de outras contas.</p>
              <h2>5. Natureza das informações</h2>
              <p>Os cálculos de preço, metas e relatórios financeiros são ferramentas de apoio à gestão. Eles não substituem a orientação de contadora, nem a escrituração contábil ou fiscal oficial. Textos e ideias gerados pelo app são sugestões e devem ser revisados por você antes de publicar ou enviar.</p>
              <h2>6. Mensagens e WhatsApp</h2>
              <p>O app nunca envia mensagens por conta própria. Ele apenas prepara textos e abre o WhatsApp para que você revise e decida se envia.</p>
              <h2>7. Disponibilidade</h2>
              <p>Buscamos manter o serviço disponível, mas podem ocorrer interrupções para manutenção ou por falhas de fornecedores de infraestrutura. Recomendamos exportar seus dados periodicamente em Perfil › Baixar meus dados.</p>
              <h2>8. Encerramento</h2>
              <p>Você pode excluir sua conta a qualquer momento em Perfil › Excluir conta. A exclusão é definitiva.</p>
              <h2>9. Contato</h2>
              <p>Dúvidas sobre estes termos: {contact}.</p>
            </>
          ) : (
            <>
              <h2>1. Quem trata seus dados</h2>
              <p>A controladora dos dados é {responsible}. Contato para assuntos de privacidade: {contact}.</p>
              <h2>2. Dados que coletamos</h2>
              <ul className="list-disc space-y-1 pl-5">
                <li>Conta: nome, e-mail e senha (guardada de forma criptografada pelo provedor de autenticação).</li>
                <li>Ateliê: nome, tipo de artesanato, WhatsApp, Instagram, cidade, logotipo e preferências.</li>
                <li>Dados que você cadastra: clientes, encomendas, orçamentos, produtos, fotos, materiais e lançamentos financeiros.</li>
                <li>Compra: e-mail, identificação do pedido, produto, valor e situação, recebidos da plataforma de pagamento. Dados de cartão não são recebidos nem armazenados pelo app.</li>
              </ul>
              <h2>3. Para que usamos</h2>
              <p>Para liberar e manter seu acesso, guardar e mostrar suas informações, gerar documentos (PDF, imagens, planilhas) e prestar suporte. Não vendemos seus dados e não usamos seus dados para publicidade.</p>
              <h2>4. Dados das suas clientes</h2>
              <p>Você é responsável pelos dados das suas clientes que cadastra no app. Cadastre apenas o necessário para atender a encomenda. Esses dados nunca aparecem no catálogo público.</p>
              <h2>5. Compartilhamento</h2>
              <p>Os dados são armazenados em provedores de infraestrutura contratados para hospedar o app e o banco de dados. A página pública do catálogo mostra apenas o que você escolhe publicar: produtos marcados como visíveis, fotos, preços e contatos do ateliê.</p>
              <h2>6. Segurança</h2>
              <p>Cada conta só acessa os próprios dados, com regras aplicadas no banco de dados. As conexões são criptografadas (HTTPS). Fotos de referência das encomendas ficam em área privada.</p>
              <h2>7. Seus direitos</h2>
              <p>Você pode consultar e corrigir seus dados no app, baixar uma cópia completa em Perfil › Baixar meus dados e excluir sua conta em Perfil › Excluir conta. O registro da compra pode ser mantido pelo prazo exigido por obrigações legais.</p>
              <h2>8. Armazenamento no aparelho</h2>
              <p>O app guarda no aparelho apenas os arquivos necessários para abrir mais rápido e a sua sessão de login. Suas informações do ateliê não ficam guardadas para uso offline.</p>
              <h2>9. Alterações</h2>
              <p>Esta política pode ser atualizada. A data da última atualização aparece no topo.</p>
            </>
          )}
        </article>
      </main>
    </div>
  );
}
