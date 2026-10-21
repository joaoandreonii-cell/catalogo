// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Quantidades } from '@/lib/grade/quantidades';
import { visaoDaGrade } from '@/lib/grade/visao';
import { PlanilhaGrade } from './PlanilhaGrade';

// Nº 02, 03 e 04 × Preto, Azul e as Sortidas; "Nº 02, Azul" é indisponível.
const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);

function Planilha({ inicial = {}, refDestacada = null, aoSelecionar = () => {} }: {
  inicial?: Quantidades;
  refDestacada?: string | null;
  aoSelecionar?: (chave: string) => void;
}) {
  const [quantidades, setQuantidades] = useState(inicial);
  return (
    <PlanilhaGrade visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} aoSelecionar={aoSelecionar} />
  );
}

const campo = (nome: string) => screen.getByRole<HTMLInputElement>('textbox', { name: nome });
const teclar = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
const linhaDe = (rotulo: string) => screen.getByRole('rowheader', { name: rotulo }).closest('tr')!;

describe('PlanilhaGrade', () => {
  it('tem cabeçalho com medida e total, e só os campos das células disponíveis', () => {
    render(<Planilha />);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida', 'Preto', 'Azul', 'Sortidas', 'Total']);
    expect(screen.queryByRole('textbox', { name: 'Nº 02, Azul' })).toBeNull();
    expect(within(linhaDe('Nº 02')).getByText('indisponível')).toBeInTheDocument();
    expect(within(linhaDe('Nº 02')).getByText('1,5 × 33 cm')).toBeInTheDocument();
  });

  it('Tab segue a ordem de leitura, linha a linha, e as indisponíveis ficam fora', () => {
    render(<Planilha />);
    const campos = screen.getAllByRole('textbox');
    expect(campos.map((c) => c.getAttribute('aria-label'))).toEqual([
      'Nº 02, Preto',
      'Nº 02, Sortidas',
      'Nº 03, Preto',
      'Nº 03, Azul',
      'Nº 03, Sortidas',
      'Nº 04, Preto',
      'Nº 04, Azul',
      'Nº 04, Sortidas',
    ]);
    expect(campos.every((c) => c.tabIndex === 0)).toBe(true);
  });

  it('as setas e o Enter movem o foco e pulam as células indisponíveis', () => {
    render(<Planilha />);
    campo('Nº 02, Preto').focus();
    teclar('ArrowRight'); // pula a indisponível "Nº 02, Azul" e chega às Sortidas
    expect(campo('Nº 02, Sortidas')).toHaveFocus();
    teclar('ArrowLeft');
    expect(campo('Nº 02, Preto')).toHaveFocus();
    teclar('ArrowDown');
    expect(campo('Nº 03, Preto')).toHaveFocus();
    teclar('ArrowRight');
    expect(campo('Nº 03, Azul')).toHaveFocus();
    teclar('ArrowUp'); // acima, "Nº 02, Azul" é indisponível e depois vem a borda
    expect(campo('Nº 03, Azul')).toHaveFocus();
    teclar('Enter');
    expect(campo('Nº 04, Azul')).toHaveFocus();
    teclar('ArrowLeft');
    expect(campo('Nº 04, Preto')).toHaveFocus();
  });

  it('digitar substitui o valor; Delete e Backspace zeram a célula', () => {
    render(<Planilha inicial={{ 'n-03|azul': 12 }} />);
    const c = campo('Nº 03, Azul');
    fireEvent.focus(c);
    expect([c.selectionStart, c.selectionEnd]).toEqual([0, 2]);
    fireEvent.change(c, { target: { value: '7' } });
    expect(c).toHaveValue('7');
    expect(fireEvent.keyDown(c, { key: 'Delete' })).toBe(false);
    expect(c).toHaveValue('');
    fireEvent.change(c, { target: { value: '5' } });
    expect(fireEvent.keyDown(c, { key: 'Backspace' })).toBe(false);
    expect(c).toHaveValue('');
  });

  it('mostra os totais por linha, por coluna e o geral', () => {
    render(<Planilha inicial={{ 'n-03|preto': 10, 'n-03|azul': 6, 'n-04|azul': 1 }} />);
    expect(within(linhaDe('Nº 03')).getAllByRole('cell').at(-1)).toHaveTextContent('16');
    const rodape = within(linhaDe('Total')).getAllByRole('cell').map((td) => td.textContent);
    expect(rodape).toEqual(['', '10', '7', '', '17']);
    fireEvent.change(campo('Nº 02, Preto'), { target: { value: '3' } });
    expect(within(linhaDe('Total')).getAllByRole('cell').at(-1)).toHaveTextContent('20');
  });

  it('avisa qual célula foi selecionada', () => {
    const aoSelecionar = vi.fn();
    render(<Planilha aoSelecionar={aoSelecionar} />);
    fireEvent.focus(campo('Nº 03, Azul'));
    expect(aoSelecionar).toHaveBeenCalledWith('n-03|azul');
  });

  it('destaca a linha da referência pedida', () => {
    render(<Planilha refDestacada="1594" />);
    expect(linhaDe('Nº 03')).toHaveAttribute('aria-current', 'true');
    expect(document.querySelectorAll('tr[aria-current]')).toHaveLength(1);
  });

  it('a linha da variante com foto ligada mostra a miniatura ao lado do rótulo', () => {
    const comFoto = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor(), fotos: [{ arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' }] }), conteudoExemplo().cores);
    render(<PlanilhaGrade visao={comFoto} quantidades={{}} refDestacada={null} aoMudar={() => {}} aoSelecionar={() => {}} />);
    expect(linhaDe('Nº 03').querySelector('img')).toHaveAttribute('src', '/img/coleira-teste-11111111-400.webp');
    expect(linhaDe('Nº 02').querySelector('img')).toBeNull();
  });

  it('a última coluna é a das Sortidas, com a amostra listrada das cores do produto, e soma no total da linha', () => {
    render(<Planilha />);
    const amostra = screen.getByRole('columnheader', { name: 'Sortidas' }).querySelector('[style]');
    // O jsdom escreve as cores em rgb(): Preto (#1B1B1B) e Azul (#1447C4), meio a meio.
    expect(amostra?.getAttribute('style')).toContain('linear-gradient(135deg, rgb(27, 27, 27) 0% 50%, rgb(20, 71, 196) 50% 100%)');
    fireEvent.change(campo('Nº 03, Sortidas'), { target: { value: '20' } });
    expect(within(linhaDe('Nº 03')).getAllByRole('cell').at(-1)).toHaveTextContent('20');
  });
});
