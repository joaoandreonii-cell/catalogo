import { nomeDeExibicao, type DadosDoCliente } from '../clientes/dados';
import { formatarWhatsapp } from '../pedido/whatsapp';
import type { LojaDaApi } from './ambiente';
import { formatarCodigo } from './acesso';
import type { Email } from './email';

/** O que todo e-mail precisa saber: a loja (assinatura) e o endereço do site, de onde saem os links. */
export type ContextoDoEmail = { loja: LojaDaApi; origem: string };

type Corpo = { assunto: string; paragrafos: string[]; botao?: { texto: string; caminho: string } };
/** Para quem vai: o e-mail e o nome da saudação (vazio quando não se sabe, como no código do cadastro: "Olá."). */
type Destinatario = Pick<DadosDoCliente, 'email' | 'contato'>;

/** As cores da marca (as mesmas de `globals.css`), escritas no HTML: os programas de e-mail não leem folha de estilo. */
const COR = { marinho: '#133163', amarelo: '#ffec17', papel: '#f4f1ea', tinta: '#15171c', cinza: '#5a5f6a' };

export function escaparHtml(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/**
 * Um e-mail em texto simples e numa versão HTML curta (spec da fase 8, §7.6): a faixa marinho com o nome da loja em amarelo
 * (sem imagem, que os programas de e-mail costumam bloquear), os parágrafos, o botão e a assinatura com os contatos.
 */
function montar(cliente: Destinatario, corpo: Corpo, { loja, origem }: ContextoDoEmail): Email {
  const saudacao = cliente.contato.trim() ? `Olá, ${cliente.contato.trim()}.` : 'Olá.';
  const assinatura = `${loja.nome} · WhatsApp ${formatarWhatsapp(loja.whatsapp)} · ${loja.email}`;
  const link = corpo.botao ? `${origem}${corpo.botao.caminho}` : null;
  const texto = [saudacao, ...corpo.paragrafos, ...(corpo.botao && link ? [`${corpo.botao.texto}: ${link}`] : []), assinatura].join('\n\n') + '\n';
  const p = (t: string) => `<p style="margin:0 0 16px">${escaparHtml(t)}</p>`;
  const botao =
    corpo.botao && link
      ? `<p style="margin:24px 0 8px"><a href="${escaparHtml(link)}" style="display:inline-block;background:${COR.amarelo};color:${COR.marinho};border:2px solid ${COR.marinho};padding:12px 20px;font-weight:bold;text-decoration:none;text-transform:uppercase">${escaparHtml(corpo.botao.texto)}</a></p>`
      : '';
  const html = [
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escaparHtml(corpo.assunto)}</title></head>`,
    `<body style="margin:0;background:${COR.papel};font-family:Arial,Helvetica,sans-serif;color:${COR.tinta}">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COR.papel}"><tr><td align="center" style="padding:24px 12px">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">`,
    `<tr><td style="background:${COR.marinho};color:${COR.amarelo};padding:16px 24px;font-size:20px;font-weight:bold;letter-spacing:1px;text-transform:uppercase">${escaparHtml(loja.nome)}</td></tr>`,
    `<tr><td style="padding:24px;font-size:16px;line-height:1.5">${p(saudacao)}${corpo.paragrafos.map(p).join('')}${botao}</td></tr>`,
    `<tr><td style="padding:16px 24px;border-top:2px solid ${COR.marinho};font-size:13px;color:${COR.cinza}">${escaparHtml(assinatura)}</td></tr>`,
    `</table></td></tr></table></body></html>`,
  ].join('');
  return { para: cliente.email, assunto: corpo.assunto, texto, html };
}

const COMO_ENTRAR = 'Entre com este e-mail para ver os preços e fazer pedidos com os dados da empresa já preenchidos. A cada entrada, você recebe um código de 6 números: não há senha.';
const ENTRAR = { texto: 'Entrar no catálogo', caminho: '/entrar' };

/** A loja aprovou o pedido de cadastro. */
export function emailDeAprovacao(cliente: DadosDoCliente, contexto: ContextoDoEmail): Email {
  const { loja } = contexto;
  return montar(
    cliente,
    { assunto: `Cadastro aprovado na ${loja.nome}`, paragrafos: [`O cadastro da ${nomeDeExibicao(cliente)} no catálogo online da ${loja.nome} foi aprovado.`, COMO_ENTRAR], botao: ENTRAR },
    contexto,
  );
}

/** A loja cadastrou o cliente direto pelo painel. */
export function emailDeBoasVindas(cliente: DadosDoCliente, contexto: ContextoDoEmail): Email {
  const { loja } = contexto;
  return montar(
    cliente,
    { assunto: `Sua conta no catálogo da ${loja.nome}`, paragrafos: [`A ${loja.nome} cadastrou a ${nomeDeExibicao(cliente)} no catálogo online.`, COMO_ENTRAR], botao: ENTRAR },
    contexto,
  );
}

/** A loja recusou o pedido de cadastro: um e-mail curto, com o WhatsApp para conversar. */
export function emailDeRecusa(cliente: DadosDoCliente, contexto: ContextoDoEmail): Email {
  const { loja } = contexto;
  return montar(
    cliente,
    {
      assunto: `Seu pedido de cadastro na ${loja.nome}`,
      paragrafos: [
        `Não foi possível aprovar o cadastro da ${nomeDeExibicao(cliente)} no catálogo online da ${loja.nome}.`,
        `Para conversar sobre isso, fale com a loja pelo WhatsApp ${formatarWhatsapp(loja.whatsapp)}.`,
      ],
    },
    contexto,
  );
}

const SE_NAO_FOI_VOCE = 'Se não foi você que pediu, ignore este e-mail: sem o código, ninguém faz nada com o seu e-mail.';

/** O código para entrar (spec §7.3 e §7.6): "Seu código de acesso: 482 913". Só um cliente ativo recebe. */
export function emailDoCodigoDeAcesso(cliente: DadosDoCliente, codigo: string, contexto: ContextoDoEmail): Email {
  const numero = formatarCodigo(codigo);
  return montar(
    cliente,
    {
      assunto: `Seu código de acesso: ${numero}`,
      paragrafos: [`Use este código para entrar no catálogo online da ${contexto.loja.nome}: ${numero}`, 'Ele vale por 30 minutos e só serve uma vez.', SE_NAO_FOI_VOCE],
    },
    contexto,
  );
}

/** O código que confirma o e-mail de um pedido de cadastro (spec §7.2). Os dados do formulário ainda não chegaram ao servidor. */
export function emailDoCodigoDoCadastro(email: string, codigo: string, contexto: ContextoDoEmail): Email {
  const numero = formatarCodigo(codigo);
  return montar(
    { email, contato: '' },
    {
      assunto: `Código para confirmar o cadastro: ${numero}`,
      paragrafos: [`Para confirmar o pedido de cadastro no catálogo online da ${contexto.loja.nome}, digite este código na página do cadastro: ${numero}`, 'Ele vale por 30 minutos.', SE_NAO_FOI_VOCE],
    },
    contexto,
  );
}

/** O aviso para a loja (o e-mail de Configurações): um pedido de cadastro confirmado espera na tela Clientes. */
export function emailDeNovoPedido(cliente: DadosDoCliente, contexto: ContextoDoEmail): Email {
  return montar(
    { email: contexto.loja.email, contato: '' },
    {
      assunto: `Novo pedido de cadastro: ${cliente.razaoSocial}`,
      paragrafos: [
        `${cliente.razaoSocial} (${cliente.cidade}/${cliente.uf}) pediu cadastro no catálogo online, com o e-mail ${cliente.email} já confirmado.`,
        'Aprove como Lojista ou como Atacado, ou recuse, na tela Clientes do painel.',
      ],
      botao: { texto: 'Abrir a tela Clientes', caminho: '/admin/clientes' },
    },
    contexto,
  );
}
