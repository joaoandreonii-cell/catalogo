import type { ReactNode } from 'react';
import type { Config } from '@/lib/conteudo/esquemas';
import { formatarCnpj } from '@/lib/pedido/cnpj';

/** A data desta versão da Política: muda junto com o texto (spec da fase 8, §7.9). */
export const DATA_DA_POLITICA = '03/11/2026';

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="texto-secao text-2xl text-marinho">{titulo}</h2>
      <div className="mt-2 space-y-3 leading-relaxed">{children}</div>
    </section>
  );
}

/**
 * A Política de Privacidade da área do cliente (spec §7.9), em português simples. Proposta do agente, aceita pelo João; não é
 * parecer jurídico, e a spec recomenda que o advogado ou o contador da loja a revise. A razão social e o CNPJ vêm de
 * Configurações; sem eles, aparece o nome da loja.
 */
export function PoliticaDePrivacidade({ loja }: { loja: Config['loja'] }) {
  const controladora = [loja.razaoSocial.trim() || loja.nome, loja.cnpj.trim() ? `CNPJ ${formatarCnpj(loja.cnpj)}` : null].filter(Boolean).join(', ');
  const email = (
    <a className="font-semibold text-marinho underline" href={`mailto:${loja.email}`}>
      {loja.email}
    </a>
  );
  return (
    <article className="max-w-[70ch]">
      <h1 className="texto-display text-[clamp(2.25rem,6vw,4rem)] text-marinho">Política de privacidade</h1>
      <p className="mt-2 font-mono text-xs uppercase text-cinza">Atualizada em {DATA_DA_POLITICA}</p>

      <Secao titulo="Quem cuida dos seus dados">
        <p>
          {controladora}, {loja.endereco}. É a controladora dos dados pessoais da área do cliente do catálogo online, como diz a Lei Geral de
          Proteção de Dados (LGPD). Para falar sobre privacidade, escreva para {email}.
        </p>
      </Secao>

      <Secao titulo="Quando esta política vale">
        <p>
          Para quem pede cadastro ou tem conta no catálogo online. Quem só olha o catálogo e manda o pedido pelo WhatsApp sem entrar não tem
          nenhum dado guardado pelo site: o pedido em montagem fica só no navegador da pessoa.
        </p>
      </Secao>

      <Secao titulo="Que dados guardamos">
        <p>
          Os do cadastro da empresa: razão social, nome fantasia, CNPJ, nome do contato, e-mail e endereço. Não pedimos CPF, telefone nem data
          de nascimento.
        </p>
        <p>
          Se você manda um pedido pelo site, guardamos uma cópia dele para o seu histórico: os produtos, as quantidades, os valores do dia,
          as observações que você escreveu e a data do envio. O pedido em si segue pelo WhatsApp.
        </p>
        <p>
          Também guardamos a data do pedido de cadastro e de cada entrada no site e, por até um dia, um registro de cada pedido de código
          (o e-mail e o endereço de internet), para impedir abuso.
        </p>
      </Secao>

      <Secao titulo="Para que usamos">
        <p>
          Para analisar o pedido de cadastro, para reconhecer você quando entra (com um código mandado ao seu e-mail), para mostrar os preços
          combinados com a loja, para preencher os dados da empresa nos pedidos e para guardar o histórico dos seus pedidos, que você pode
          repetir. Não usamos os dados para propaganda.
        </p>
        <p>A base legal é a execução de contrato e dos procedimentos que vêm antes dele, a pedido do titular (LGPD, art. 7º, V).</p>
      </Secao>

      <Secao titulo="Com quem os dados ficam">
        <p>
          A Cloudflare hospeda o site e guarda os dados. O Resend envia os e-mails (os códigos e os avisos do cadastro). As duas empresas têm
          servidores fora do Brasil, então há transferência internacional dos dados. Não vendemos nem passamos os dados para mais ninguém.
        </p>
      </Secao>

      <Secao titulo="Por quanto tempo">
        <p>
          Enquanto a conta existir. Um pedido de cadastro recusado é apagado na hora. Os códigos valem 30 minutos e a entrada no site, 6
          meses; vencidos, são apagados.
        </p>
        <p>
          Quando a conta é excluída, por você em Minha conta ou pela loja, tudo é apagado na hora, inclusive o histórico de pedidos. As
          cópias de segurança automáticas do banco de dados ainda guardam os dados por até 7 dias, e depois eles somem.
        </p>
      </Secao>

      <Secao titulo="Cookies e o que fica no seu navegador">
        <p>
          O site usa um cookie só, o da entrada, e só depois que você entra. Ele é estritamente necessário: sem ele, o site não sabe que você
          entrou. Não há cookies de propaganda nem de estatística.
        </p>
        <p>
          O navegador também guarda o pedido em montagem e, depois de entrar, o nome da empresa, para mostrar no alto da página. Depois de
          cada pedido enviado, guarda também, por até um dia, o e-mail da conta e os produtos e as quantidades dele, sem valores, para o
          histórico não ficar duplicado, e as observações enquanto o pedido não entra no histórico, para tentar de novo. Isso é apagado ao
          sair da conta; o que passou de um dia é descartado na próxima vez que você abrir o pedido ou Minha conta.
        </p>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Em Minha conta, você vê e corrige os dados da empresa (o e-mail e o CNPJ, a loja corrige para você) e pode excluir a conta. Para
          pedir uma cópia dos dados, uma correção, a exclusão ou qualquer informação sobre eles, escreva para {email}.
        </p>
        <p>Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
      </Secao>

      <Secao titulo="Segurança">
        <p>
          Os códigos e as entradas ficam guardados de um jeito que nem quem lê o banco de dados consegue usar. Só quem entra no painel da loja,
          com a senha, vê os dados dos clientes.
        </p>
      </Secao>

      <Secao titulo="Mudanças nesta política">
        <p>Se esta política mudar, a data no começo da página muda junto.</p>
      </Secao>
    </article>
  );
}
