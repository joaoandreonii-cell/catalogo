// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Quantidades } from '@/lib/grade/quantidades';
import { visaoDaGrade } from '@/lib/grade/visao';
import { SanfonaGrade } from './SanfonaGrade';

// Nº 02, 03 e 04 × Preto, Azul e as Sortidas; "Nº 02, Azul" é indisponível.
const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);

function Sanfona({ inicial = {}, refDestacada = null, precos }: { inicial?: Quantidades; refDestacada?: string | null; precos?: Record<string, number> }) {
  const [quantidades, setQuantidades] = useState(inicial);
  return <SanfonaGrade visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} precos={precos} />;
}

const faixa = (cor: 'Preto' | 'Azul') => screen.getByRole('button', { name: new RegExp(`^${cor},`) });
const painel = (cor: 'Preto' | 'Azul') => document.getElementById(faixa(cor).getAttribute('aria-controls')!)!;

describe('SanfonaGrade', () => {
  it('para quem entrou, o preço do tamanho aparece ao lado da medida em todas as faixas', () => {
    render(<Sanfona precos={{ 'n-02': 780, 'n-03': 820 }} />);
    expect(within(painel('Preto')).getByText('R$ 7,80/un.')).toBeInTheDocument();
    expect(within(painel('Preto')).getByText('R$ 8,20/un.')).toBeInTheDocument();
    expect(within(painel('Preto')).getByText('sob consulta')).toBeInTheDocument();
    expect(within(painel('Azul')).getByText('R$ 8,20/un.')).toBeInTheDocument();
    expect(painel('Preto').textContent).toContain('1,5 × 33 cm · R$ 7,80/un.');
  });

  it('sem os preços (visitante anônimo), nada de R$ nem "sob consulta"', () => {
    render(<Sanfona />);
    expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
  });

  it('uma faixa por cor com o total ("—" sem itens); abre a primeira faixa com itens', () => {
    render(<Sanfona inicial={{ 'n-03|azul': 5, 'n-04|azul': 15 }} />);
    expect(faixa('Preto')).toHaveAccessibleName('Preto, sem itens');
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'false');
    expect(faixa('Azul')).toHaveAccessibleName('Azul, 20 un.');
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('textbox', { name: 'Nº 03, Azul' })).toHaveValue('5');
    expect(screen.queryByRole('textbox', { name: 'Nº 03, Preto' })).toBeNull();
  });

  it('sem itens, abre a primeira faixa', () => {
    render(<Sanfona />);
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'true');
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'false');
  });

  it('tocar numa faixa abre essa e fecha a outra; tocar de novo fecha', () => {
    render(<Sanfona />);
    fireEvent.click(faixa('Azul'));
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'true');
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(faixa('Azul'));
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });

  it('os botões de 44 px somam e subtraem, e o total da faixa acompanha', () => {
    render(<Sanfona />);
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar Nº 03, Preto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar Nº 03, Preto' }));
    expect(faixa('Preto')).toHaveAccessibleName('Preto, 2 un.');
    fireEvent.change(screen.getByRole('textbox', { name: 'Nº 04, Preto' }), { target: { value: '10' } });
    expect(faixa('Preto')).toHaveAccessibleName('Preto, 12 un.');
  });

  it('a combinação indisponível aparece com o texto "indisponível", sem controles', () => {
    render(<Sanfona />);
    fireEvent.click(faixa('Azul'));
    const linha = within(painel('Azul')).getByText('Nº 02').closest('li')!;
    expect(within(linha).getByText('indisponível')).toBeInTheDocument();
    expect(within(linha).queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Nº 03, Azul' })).toBeInTheDocument();
  });

  it('a faixa em que o lojista mexeu não fecha quando o total dela volta a zero', () => {
    render(<Sanfona inicial={{ 'n-03|preto': 1, 'n-04|azul': 2 }} />);
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Diminuir Nº 03, Preto' }));
    expect(faixa('Preto')).toHaveAccessibleName('Preto, sem itens');
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'true');
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'false');
  });

  it('destaca a linha da referência pedida dentro da faixa aberta', () => {
    render(<Sanfona refDestacada="1595" />);
    const destacadas = painel('Preto').querySelectorAll('li[aria-current="true"]');
    expect(destacadas).toHaveLength(1);
    expect(destacadas[0]).toHaveTextContent('Nº 04');
  });

  it('dentro da faixa, a variante com foto ligada mostra a miniatura', () => {
    const comFoto = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor(), fotos: [{ arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' }] }), conteudoExemplo().cores);
    render(<SanfonaGrade visao={comFoto} quantidades={{}} refDestacada={null} aoMudar={() => {}} />);
    const linha = (rotulo: string) => within(painel('Preto')).getByText(rotulo).closest('li')!;
    expect(linha('Nº 03').querySelector('img')).toHaveAttribute('src', '/img/coleira-teste-11111111-400.webp');
    expect(linha('Nº 02').querySelector('img')).toBeNull();
  });

  it('a última faixa é a das Sortidas, com a amostra listrada das cores', () => {
    render(<Sanfona />);
    const faixas = screen.getAllByRole('button', { expanded: false }).concat(screen.getAllByRole('button', { expanded: true }));
    expect(faixas.map((b) => b.getAttribute('aria-label')).sort()).toEqual(['Azul, sem itens', 'Preto, sem itens', 'Sortidas, sem itens']);
    const sortidas = screen.getByRole('button', { name: 'Sortidas, sem itens' });
    expect(sortidas.closest('li')).toBe(screen.getByRole('list', { name: 'Cor' }).lastElementChild);
    expect(sortidas.querySelector('[style]')?.getAttribute('style')).toContain('linear-gradient');
  });
});
