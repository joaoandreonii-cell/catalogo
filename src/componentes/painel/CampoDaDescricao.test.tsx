// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { CampoDaDescricao } from './CampoDaDescricao';

function Campo({ inicial }: { inicial: string }) {
  const [texto, setTexto] = useState(inicial);
  return <CampoDaDescricao valor={texto} aoMudar={setTexto} />;
}

const caixa = () => screen.getByLabelText<HTMLTextAreaElement>('Descrição');
const selecionar = (inicio: number, fim: number) => caixa().setSelectionRange(inicio, fim);
const clicar = (nome: string) => fireEvent.click(screen.getByRole('button', { name: nome }));

describe('CampoDaDescricao (spec da 7b, §3.3)', () => {
  it('selecionar e clicar em Negrito põe as marcas e mantém a palavra selecionada; clicar de novo tira', () => {
    render(<Campo inicial="Couro atanado." />);
    selecionar(6, 13);
    clicar('B (negrito)');
    expect(caixa()).toHaveValue('Couro **atanado**.');
    expect([caixa().selectionStart, caixa().selectionEnd]).toEqual([8, 15]);
    clicar('B (negrito)');
    expect(caixa()).toHaveValue('Couro atanado.');
  });

  it('Subtítulo, Lista e Itálico, e a prévia "Como vai ficar no site" acompanha', () => {
    render(<Campo inicial={'Cuidados\nLimpe com pano\nGuarde seco'} />);
    selecionar(0, 0);
    clicar('Subtítulo');
    expect(caixa()).toHaveValue('## Cuidados\nLimpe com pano\nGuarde seco');
    selecionar(12, 38);
    clicar('Lista');
    expect(caixa()).toHaveValue('## Cuidados\n- Limpe com pano\n- Guarde seco');
    selecionar(24, 28);
    clicar('I (itálico)');
    expect(caixa()).toHaveValue('## Cuidados\n- Limpe com *pano*\n- Guarde seco');

    const previa = within(screen.getByRole('region', { name: 'Como vai ficar no site' }));
    expect(previa.getByRole('heading', { level: 4, name: 'Cuidados' })).toBeInTheDocument();
    expect(previa.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Limpe com pano', 'Guarde seco']);
    expect(previa.getByText('pano').tagName).toBe('EM');
  });

  it('o nome acessível de cada botão começa pelo texto que se vê (B, I, Subtítulo, Lista), para quem usa comando de voz', () => {
    render(<Campo inicial="" />);
    const botoes = within(screen.getByRole('group', { name: 'Formatação da descrição' })).getAllByRole('button');
    expect(botoes.map((b) => b.textContent)).toEqual(['B', 'I', 'Subtítulo', 'Lista']);
    for (const botao of botoes) {
      const visivel = botao.textContent ?? '';
      const nome = botao.getAttribute('aria-label') ?? visivel;
      expect(nome, `nome de "${visivel}"`).toMatch(new RegExp(`^${visivel}\\b`));
    }
  });

  it('digitar continua funcionando como numa caixa de texto comum', () => {
    render(<Campo inicial="" />);
    fireEvent.change(caixa(), { target: { value: 'Couro **bom**' } });
    expect(caixa()).toHaveValue('Couro **bom**');
    expect(within(screen.getByRole('region', { name: 'Como vai ficar no site' })).getByText('bom').tagName).toBe('STRONG');
  });
});
