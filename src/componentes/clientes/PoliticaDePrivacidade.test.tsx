// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { DATA_DA_POLITICA, PoliticaDePrivacidade } from './PoliticaDePrivacidade';

const LOJA = conteudoExemplo().config.loja;

describe('PoliticaDePrivacidade', () => {
  it('diz quem é a controladora, com a razão social e o CNPJ de Configurações, e o e-mail do canal de privacidade', () => {
    render(<PoliticaDePrivacidade loja={{ ...LOJA, razaoSocial: 'Pacce Indústria de Artefatos de Couro Ltda', cnpj: '11222333000181' }} />);
    expect(screen.getByRole('heading', { name: 'Política de privacidade', level: 1 })).toBeInTheDocument();
    expect(screen.getByText(`Atualizada em ${DATA_DA_POLITICA}`)).toBeInTheDocument();
    expect(screen.getByText(/^Pacce Indústria de Artefatos de Couro Ltda, CNPJ 11\.222\.333\/0001-81, Rua Fortunato Melotto/)).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'pacce@pacce.com.br' })) expect(link).toHaveAttribute('href', 'mailto:pacce@pacce.com.br');
  });

  it('sem razão social nem CNPJ em Configurações, a controladora aparece pelo nome da loja', () => {
    render(<PoliticaDePrivacidade loja={{ ...LOJA, razaoSocial: '', cnpj: '' }} />);
    expect(screen.getByText(/^Pacce Coleiras, Rua Fortunato Melotto/)).toBeInTheDocument();
  });

  it('tem o que a spec pede: dados, finalidade, base legal, quem processa, transferência, prazo, cookie, direitos e o backup de 7 dias', () => {
    const { container } = render(<PoliticaDePrivacidade loja={LOJA} />);
    const texto = container.textContent ?? '';
    for (const trecho of [
      'Não pedimos CPF, telefone nem data de nascimento.',
      'LGPD, art. 7º, V',
      'A Cloudflare hospeda o site e guarda os dados. O Resend envia os e-mails',
      'há transferência internacional dos dados',
      'Enquanto a conta existir.',
      'por até 7 dias',
      'Ele é estritamente necessário',
      'pode excluir a conta',
      'Autoridade Nacional de Proteção de Dados (ANPD)',
    ])
      expect(texto, trecho).toContain(trecho);
  });

  it('diz que o site guarda uma cópia de cada pedido enviado, para o histórico, que ela é apagada com a conta, e o que o navegador lembra do envio', () => {
    const { container } = render(<PoliticaDePrivacidade loja={LOJA} />);
    const texto = container.textContent ?? '';
    for (const trecho of [
      'guardamos uma cópia dele para o seu histórico: os produtos, as quantidades, os valores do dia, as observações que você escreveu e a data do envio',
      'guardar o histórico dos seus pedidos, que você pode repetir',
      'tudo é apagado na hora, inclusive o histórico de pedidos',
      'guarda também, por até um dia, o e-mail da conta e os produtos e as quantidades dele, sem valores',
      'as observações enquanto o pedido não entra no histórico',
      'Isso é apagado ao sair da conta; o que passou de um dia é descartado na próxima vez que você abrir o pedido ou Minha conta',
    ])
      expect(texto, trecho).toContain(trecho);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Quem cuida dos seus dados',
      'Quando esta política vale',
      'Que dados guardamos',
      'Para que usamos',
      'Com quem os dados ficam',
      'Por quanto tempo',
      'Cookies e o que fica no seu navegador',
      'Seus direitos',
      'Segurança',
      'Mudanças nesta política',
    ]);
  });

  it('não conta que existem categorias de cliente (spec §3, anti-metas)', () => {
    const { container } = render(<PoliticaDePrivacidade loja={LOJA} />);
    expect(container.textContent).not.toMatch(/lojista|atacado|categoria/i);
  });
});
