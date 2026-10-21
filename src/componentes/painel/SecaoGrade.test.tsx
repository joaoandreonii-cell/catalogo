// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

async function abrir(id = 'coleira-teste') {
  busca = `id=${id}`;
  const painel = await renderizarNoPainel(<EditorDeProduto />);
  const grade = () => within(screen.getByRole('region', { name: 'Grade' }));
  const gradeDe = () => painel.central.obter().conteudo!.produtos.find((p) => p.id === id)!.grade;
  return { ...painel, grade, gradeDe };
}

const ids = (valores: { id: string }[] | undefined) => valores?.map((v) => v.id);

describe('SecaoGrade (montador, spec §9.3)', () => {
  describe('passo 1: forma', () => {
    it('mostra a forma atual do produto', async () => {
      const { grade } = await abrir();
      expect(grade().getByRole('radio', { name: /Dois eixos/ })).toBeChecked();
      expect(grade().getByRole('radio', { name: /Sem variação/ })).not.toBeChecked();
    });

    it('ampliar de "sem variação" para "um eixo" cria o eixo principal "Tamanho", sem pedir confirmação', async () => {
      const { grade, gradeDe } = await abrir('cinto-teste');
      expect(grade().getByRole('radio', { name: /Sem variação/ })).toBeChecked();
      fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
      expect(gradeDe().principal).toEqual({ nome: 'Tamanho', tipo: 'texto', valores: [] });
      expect(screen.queryByRole('dialog', { name: 'Mudar a forma da grade?' })).toBeNull();
      expect(grade().getByRole('heading', { name: /2\. Eixo principal/ })).toBeInTheDocument();
      expect(grade().queryByRole('heading', { name: /3\. Eixo secundário/ })).toBeNull();
    });

    it('reduzir uma grade com dados pede confirmação, mostra quanto se perde e só então muda', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
      const dialogo = screen.getByRole('dialog', { name: 'Mudar a forma da grade?' });
      expect(within(dialogo).getByText(/apaga 3 itens da grade/)).toBeInTheDocument();
      expect(gradeDe().secundario).not.toBeNull();
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Mudar e apagar' }));
      expect(gradeDe()).toMatchObject({ secundario: null, indisponiveis: [] });
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-02', 'n-03', 'n-04']);
    });

    it('cancelar a redução deixa tudo como estava', async () => {
      const { grade, gradeDe, central } = await abrir();
      fireEvent.click(grade().getByRole('radio', { name: /Sem variação/ }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Mudar a forma da grade?' })).getByRole('button', { name: 'Cancelar' }));
      expect(gradeDe().principal).not.toBeNull();
      expect(central.obter().alteracoes).toBe(0);
    });
  });

  describe('passo 2: eixo principal', () => {
    it('mostra o nome, o tipo e os valores com rótulo, medida e REF', async () => {
      const { grade } = await abrir();
      expect(grade().getByLabelText('Nome do eixo principal')).toHaveValue('Tamanho');
      expect(grade().getByLabelText('Tipo do eixo principal')).toHaveValue('texto');
      expect(grade().getByLabelText('Rótulo do valor 2 do eixo principal')).toHaveValue('Nº 03');
      expect(grade().getByLabelText('Medida do valor 2')).toHaveValue('1,5 × 36 cm');
      expect(grade().getByLabelText('REF do valor 2')).toHaveValue('1594');
    });

    it('edita o nome do eixo, o rótulo (o id não muda), a medida e a REF', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Nome do eixo principal'), { target: { value: 'Comprimento' } });
      fireEvent.change(grade().getByLabelText('Rótulo do valor 1 do eixo principal'), { target: { value: 'Número 2' } });
      fireEvent.change(grade().getByLabelText('Medida do valor 1'), { target: { value: '20 cm' } });
      fireEvent.change(grade().getByLabelText('REF do valor 1'), { target: { value: '1700' } });
      expect(gradeDe().principal).toMatchObject({ nome: 'Comprimento', valores: [{ id: 'n-02', rotulo: 'Número 2', medida: '20 cm', ref: '1700' }, expect.anything(), expect.anything()] });
    });

    it('limpar a medida apaga o campo (não deixa texto vazio no arquivo)', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Medida do valor 1'), { target: { value: '' } });
      expect(gradeDe().principal?.valores[0]).not.toHaveProperty('medida');
    });

    it('adiciona um valor pelo campo (com Enter) e pela lista colada', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Novo valor do eixo principal'), { target: { value: 'Nº 05' } });
      fireEvent.submit(grade().getByLabelText('Novo valor do eixo principal').closest('form')!);
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-02', 'n-03', 'n-04', 'n-05']);
      expect(grade().getByLabelText('Novo valor do eixo principal')).toHaveValue('');

      fireEvent.change(grade().getByLabelText(/^Colar lista de valores do eixo principal/), { target: { value: 'Nº 06, Nº 07\nNº 05' } });
      fireEvent.click(grade().getByRole('button', { name: 'Criar valores da lista' }));
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-02', 'n-03', 'n-04', 'n-05', 'n-06', 'n-07']);
      expect(grade().getAllByLabelText(/^Rótulo do valor \d+ do eixo principal/)).toHaveLength(6);
    });

    it('sobe, desce e remove valores, e o foco acompanha o valor que subiu', async () => {
      const { grade, gradeDe } = await abrir();
      const descer = grade().getByRole('button', { name: 'Descer o valor 1 do eixo principal' });
      descer.focus();
      fireEvent.click(descer);
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-03', 'n-02', 'n-04']);
      expect(document.activeElement).toBe(descer);
      expect(descer).toHaveAccessibleName('Descer o valor 2 do eixo principal');
      fireEvent.click(grade().getByRole('button', { name: 'Remover o valor 1 do eixo principal' }));
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-02', 'n-04']);
      expect(gradeDe().indisponiveis).toEqual(['n-02|azul']);
    });

    it('o valor que chega ao fim da lista mantém o foco no botão, que avisa "indisponível"', async () => {
      const { grade, gradeDe } = await abrir();
      const descer = grade().getByRole('button', { name: 'Descer o valor 1 do eixo principal' });
      descer.focus();
      fireEvent.click(descer);
      fireEvent.click(grade().getByRole('button', { name: 'Descer o valor 2 do eixo principal' }));
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-03', 'n-04', 'n-02']);
      expect(document.activeElement).toBe(descer);
      expect(descer).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(descer);
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-03', 'n-04', 'n-02']);
    });

    it('remover um valor tira as combinações indisponíveis que o citam', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.click(grade().getByRole('button', { name: 'Remover o valor 1 do eixo principal' }));
      expect(gradeDe().indisponiveis).toEqual([]);
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-03', 'n-04']);
    });

    it('remover o valor que uma foto mostra solta a foto, que volta a ser do produto todo', async () => {
      const { grade, central } = await abrir();
      const foto = () => central.obter().conteudo!.produtos.find((p) => p.id === 'coleira-teste')!.fotos[0];
      fireEvent.change(screen.getByLabelText('A foto 1 mostra'), { target: { value: 'n-02' } });
      expect(foto().variante).toBe('n-02');
      fireEvent.click(grade().getByRole('button', { name: 'Remover o valor 2 do eixo principal' }));
      expect(foto().variante).toBe('n-02');
      fireEvent.click(grade().getByRole('button', { name: 'Remover o valor 1 do eixo principal' }));
      expect(foto()).not.toHaveProperty('variante');
      expect(screen.getByLabelText('A foto 1 mostra')).toHaveValue('');
    });

    it('trocar o tipo com valores pede confirmação e recomeça os valores', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Tipo do eixo principal'), { target: { value: 'cor' } });
      const dialogo = screen.getByRole('dialog', { name: 'Trocar o tipo do eixo?' });
      expect(within(dialogo).getByText(/apaga os 3 valores/)).toBeInTheDocument();
      expect(gradeDe().principal?.tipo).toBe('texto');
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Trocar e apagar os valores' }));
      expect(gradeDe().principal).toEqual({ nome: 'Tamanho', tipo: 'cor', valores: [] });
      expect(gradeDe().indisponiveis).toEqual([]);
      expect(grade().getByRole('group', { name: /Cores do eixo principal/ })).toBeInTheDocument();
    });

    it('trocar o tipo de um eixo vazio não pergunta nada', async () => {
      const { grade, gradeDe } = await abrir('cinto-teste');
      fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
      fireEvent.change(grade().getByLabelText('Tipo do eixo principal'), { target: { value: 'cor' } });
      expect(gradeDe().principal?.tipo).toBe('cor');
    });
  });

  describe('passo 3: eixo secundário (cores da paleta)', () => {
    it('mostra as cores da paleta marcadas, sem medida nem REF', async () => {
      const { grade } = await abrir();
      const cores = grade().getByRole('group', { name: /Cores do eixo secundário/ });
      expect(within(cores).getByLabelText('Preto')).toBeChecked();
      expect(within(cores).getByLabelText('Azul')).toBeChecked();
      expect(grade().queryByLabelText(/Medida do valor .*secundário/)).toBeNull();
    });

    it('liga e desliga cores; desligar uma limpa as combinações dela', async () => {
      const { grade, gradeDe } = await abrir();
      const cores = within(grade().getByRole('group', { name: /Cores do eixo secundário/ }));
      fireEvent.click(cores.getByLabelText('Azul'));
      expect(ids(gradeDe().secundario?.valores)).toEqual(['preto']);
      expect(gradeDe().indisponiveis).toEqual([]);
      fireEvent.click(cores.getByLabelText('Azul'));
      expect(ids(gradeDe().secundario?.valores)).toEqual(['preto', 'azul']);
    });

    it('um eixo secundário de texto tem só o rótulo', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Tipo do eixo secundário'), { target: { value: 'texto' } });
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Trocar o tipo do eixo?' })).getByRole('button', { name: 'Trocar e apagar os valores' }));
      fireEvent.change(grade().getByLabelText('Novo valor do eixo secundário'), { target: { value: 'Liso' } });
      fireEvent.submit(grade().getByLabelText('Novo valor do eixo secundário').closest('form')!);
      expect(gradeDe().secundario).toEqual({ nome: 'Cor', tipo: 'texto', valores: [{ id: 'liso', rotulo: 'Liso' }] });
      expect(grade().queryByLabelText('Medida do valor 1')).toBeInTheDocument();
      expect(grade().queryAllByLabelText(/^Medida do valor/)).toHaveLength(3);
    });
  });

  describe('passo 4: matriz de disponibilidade', () => {
    it('mostra as combinações, e as indisponíveis aparecem marcadas', async () => {
      const { grade } = await abrir();
      const matriz = within(grade().getByRole('region', { name: '4. Combinações que não existem' }));
      expect(matriz.getByRole('button', { name: 'Nº 02, Azul: indisponível' })).toHaveAttribute('aria-pressed', 'true');
      expect(matriz.getByRole('button', { name: 'Nº 02, Preto: disponível' })).toHaveAttribute('aria-pressed', 'false');
      expect(matriz.getAllByRole('button')).toHaveLength(6);
    });

    it('um clique alterna a célula entre disponível e indisponível', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.click(grade().getByRole('button', { name: 'Nº 04, Preto: disponível' }));
      expect(gradeDe().indisponiveis).toEqual(['n-02|azul', 'n-04|preto']);
      expect(grade().getByRole('button', { name: 'Nº 04, Preto: indisponível' })).toBeInTheDocument();
      fireEvent.click(grade().getByRole('button', { name: 'Nº 02, Azul: indisponível' }));
      expect(gradeDe().indisponiveis).toEqual(['n-04|preto']);
    });

    it('só existe com dois eixos', async () => {
      const { grade } = await abrir();
      fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Mudar a forma da grade?' })).getByRole('button', { name: 'Mudar e apagar' }));
      expect(grade().queryByRole('heading', { name: /4\. Combinações/ })).toBeNull();
    });

    it('sem valores nos dois eixos, explica em vez de mostrar uma tabela vazia', async () => {
      const { grade } = await abrir('cinto-teste');
      fireEvent.click(grade().getByRole('radio', { name: /Dois eixos/ }));
      expect(grade().getByText('Cadastre valores nos dois eixos para marcar as combinações que não existem.')).toBeInTheDocument();
    });
  });

  it('lembretes do passo a passo (eixo sem valores), sem bloquear nada', async () => {
    const { grade } = await abrir('cinto-teste');
    fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
    expect(grade().getByRole('status')).toHaveTextContent('O eixo principal precisa de pelo menos um valor.');
  });

  it('a grade montada passa na validação da publicação', async () => {
    const { grade, central } = await abrir('cinto-teste');
    fireEvent.click(grade().getByRole('radio', { name: /Dois eixos/ }));
    fireEvent.change(grade().getByLabelText(/^Colar lista de valores do eixo principal/), { target: { value: 'P, M, G' } });
    fireEvent.click(grade().getByRole('button', { name: 'Criar valores da lista' }));
    fireEvent.click(within(grade().getByRole('group', { name: /Cores do eixo secundário/ })).getByLabelText('Preto'));
    fireEvent.click(grade().getByRole('button', { name: 'P, Preto: disponível' }));
    const { validarTrabalho, temErro } = await import('@/lib/painel/validar');
    expect(temErro(validarTrabalho(central.obter().base!, central.obter().rascunho!))).toBe(false);
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'cinto-teste')?.grade.indisponiveis).toEqual(['p|preto']);
  });
});
