import { describe, expect, it } from 'vitest';
import { normalizarDadosDoCliente } from '../clientes/dados';
import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
import { formatarWhatsapp } from '../pedido/whatsapp';
import { emailDeAprovacao, emailDeBoasVindas, emailDeRecusa, escaparHtml } from './emails-de-clientes';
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
});
