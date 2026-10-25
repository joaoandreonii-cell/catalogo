import { describe, expect, it } from 'vitest';
import { normalizarDadosDoCliente } from '../clientes/dados';
import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
import { formatarWhatsapp } from '../pedido/whatsapp';
import { emailDeAprovacao, emailDeBoasVindas, emailDeNovoPedido, emailDeRecusa, emailDoCodigoDeAcesso, emailDoCodigoDoCadastro, escaparHtml } from './emails-de-clientes';
import { LOJA_DE_TESTE } from './teste-api';

const CLIENTE = normalizarDadosDoCliente(CLIENTE_VALIDO);
const CONTEXTO = { loja: LOJA_DE_TESTE, origem: 'https://catalogo.test' };
const ASSINATURA = 'Loja de Teste · WhatsApp (49) 3555-2636 · loja@loja.test';

describe('e-mails dos clientes', () => {
  it('aprovação: para o e-mail do cliente, com o link para entrar e a assinatura da loja', () => {
    const email = emailDeAprovacao(CLIENTE, CONTEXTO);
    expect(email.para).toBe('compras@boavista.com.br');
    expect(email.assunto).toBe('Cadastro aprovado na Loja de Teste');
    expect(email.texto).toBe(
      [
        'Olá, Maria Souza.',
        'O cadastro da Boa Vista Agro no catálogo online da Loja de Teste foi aprovado.',
        'Entre com este e-mail para ver os preços e fazer pedidos com os dados da empresa já preenchidos. A cada entrada, você recebe um código de 6 números: não há senha.',
        'Entrar no catálogo: https://catalogo.test/entrar',
        ASSINATURA,
      ].join('\n\n') + '\n',
    );
    expect(email.html).toContain('href="https://catalogo.test/entrar"');
    expect(email.html).toContain('>Entrar no catálogo</a>');
    expect(email.html).toContain('<html lang="pt-BR">');
  });

  it('boas-vindas: diz que a loja fez o cadastro, com o mesmo link', () => {
    const email = emailDeBoasVindas(CLIENTE, CONTEXTO);
    expect(email.assunto).toBe('Sua conta no catálogo da Loja de Teste');
    expect(email.texto).toContain('A Loja de Teste cadastrou a Boa Vista Agro no catálogo online.');
    expect(email.texto).toContain('Entrar no catálogo: https://catalogo.test/entrar');
  });

  it('recusa: curta, com o WhatsApp da loja e sem link para entrar; sem nome fantasia, usa a razão social', () => {
    const email = emailDeRecusa({ ...CLIENTE, nomeFantasia: '' }, CONTEXTO);
    expect(email.assunto).toBe('Seu pedido de cadastro na Loja de Teste');
    expect(email.texto).toContain('Não foi possível aprovar o cadastro da Agropecuária Boa Vista Ltda no catálogo online da Loja de Teste.');
    expect(email.texto).toContain('Para conversar sobre isso, fale com a loja pelo WhatsApp (49) 3555-2636.');
    expect(email.texto).not.toContain('/entrar');
    expect(email.html).not.toContain('<a ');
  });

  it('o que o cliente digitou nunca vira HTML', () => {
    const email = emailDeAprovacao({ ...CLIENTE, nomeFantasia: '<script>alert(1)</script>', contato: 'Ana & "Bia"' }, CONTEXTO);
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(email.html).toContain('Olá, Ana &amp; &quot;Bia&quot;.');
    expect(escaparHtml(`<a href='x'>&</a>`)).toBe('&lt;a href=&#39;x&#39;&gt;&amp;&lt;/a&gt;');
  });

  it('o WhatsApp da loja aparece formatado, fixo ou celular', () => {
    expect(formatarWhatsapp('554935552636')).toBe('(49) 3555-2636');
    expect(formatarWhatsapp('5549999998888')).toBe('(49) 99999-8888');
    expect(formatarWhatsapp('123')).toBe('123');
  });

  it('código de acesso: o número no assunto e no texto, com a validade e o aviso para quem não pediu', () => {
    const email = emailDoCodigoDeAcesso(CLIENTE, '482913', CONTEXTO);
    expect([email.para, email.assunto]).toEqual(['compras@boavista.com.br', 'Seu código de acesso: 482 913']);
    expect(email.texto).toBe(
      [
        'Olá, Maria Souza.',
        'Use este código para entrar no catálogo online da Loja de Teste: 482 913',
        'Ele vale por 30 minutos e só serve uma vez.',
        'Se não foi você que pediu, ignore este e-mail: sem o código, ninguém faz nada com o seu e-mail.',
        ASSINATURA,
      ].join('\n\n') + '\n',
    );
    expect(email.html).not.toContain('<a ');
  });

  it('código do cadastro: só com o e-mail (o resto do formulário ainda está no navegador), sem nome na saudação', () => {
    const email = emailDoCodigoDoCadastro('novo@cliente.com.br', '007300', CONTEXTO);
    expect([email.para, email.assunto]).toEqual(['novo@cliente.com.br', 'Código para confirmar o cadastro: 007 300']);
    expect(email.texto.startsWith('Olá.\n\nPara confirmar o pedido de cadastro no catálogo online da Loja de Teste, digite este código na página do cadastro: 007 300')).toBe(true);
  });

  it('novo pedido: vai para o e-mail da loja, com o nome, a cidade, o e-mail do cliente e o link para a tela Clientes', () => {
    const email = emailDeNovoPedido(CLIENTE, CONTEXTO);
    expect([email.para, email.assunto]).toEqual(['loja@loja.test', 'Novo pedido de cadastro: Agropecuária Boa Vista Ltda']);
    expect(email.texto).toContain('Agropecuária Boa Vista Ltda (Capinzal/SC) pediu cadastro no catálogo online, com o e-mail compras@boavista.com.br já confirmado.');
    expect(email.texto).toContain('Abrir a tela Clientes: https://catalogo.test/admin/clientes');
    expect(emailDeNovoPedido({ ...CLIENTE, razaoSocial: '<b>Loja</b>' }, CONTEXTO).html).not.toContain('<b>Loja</b>');
  });
});
