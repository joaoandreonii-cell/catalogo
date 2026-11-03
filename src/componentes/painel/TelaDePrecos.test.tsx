// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { serializarJson } from '@/lib/conteudo/serializar';
import { precosDeTrabalho } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { ITEM_UNICO, type Precos } from '@/lib/precos/esquema';
import { renderizarNoPainel } from './teste-central';
import { TelaDePrecos } from './TelaDePrecos';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/precos' }));

const PUBLICADOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } },
  },
};

async function abrir() {
  const servidor = await criarServidorDeTeste({ ...arquivosDoRepositorioDeTeste(), 'content/precos.json': serializarJson(PUBLICADOS) });
  const painel = await renderizarNoPainel(<TelaDePrecos />, { servidor });
  const precos = () => {
    const { base, rascunho } = painel.central.obter();
    return precosDeTrabalho(base!, rascunho!);
  };
  const campo = (nome: string) => screen.getByLabelText(nome) as HTMLInputElement;
  return { ...painel, precos, campo };
}

describe('TelaDePrecos (spec da fase 8, §6.2)', () => {
  it('lista cada produto com seus tamanhos, a medida, a REF e um campo por categoria', async () => {
    const { campo } = await abrir();
    const coleira = within(screen.getByRole('region', { name: 'Coleira Teste' }));
    expect(coleira.getByText('Nº 02')).toBeInTheDocument();
    expect(coleira.getByText('1,5 × 33 cm')).toBeInTheDocument();
    expect(coleira.getByText('REF 1593')).toBeInTheDocument();
    expect(campo('Coleira Teste, Nº 02, preço Lojista')).toHaveValue('7,80');
    expect(campo('Coleira Teste, Nº 02, preço Atacado')).toHaveValue('6,90');
    expect(campo('Coleira Teste, Nº 03, preço Lojista')).toHaveValue('');
    expect(campo('Cinto Teste, preço único, preço Lojista')).toHaveValue('89,00');
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Cinto Teste', 'Bainha Teste', 'Coleira Teste']);
  });

  it('o preço vale ao sair do campo, fica realçado com o publicado riscado, e é uma alteração', async () => {
    const { campo, precos, central } = await abrir();
    const lojista = campo('Coleira Teste, Nº 02, preço Lojista');
    fireEvent.change(lojista, { target: { value: '8,4' } });
    expect(precos().precos['coleira-teste']['n-02'].lojista).toBe(780);
    fireEvent.blur(lojista);
    expect(precos().precos['coleira-teste']['n-02'].lojista).toBe(840);
    expect(lojista).toHaveValue('8,40');
    expect(lojista).toHaveAccessibleDescription('Publicado: 7,80');
    expect(central.obter().alteracoes).toBe(1);
  });

  it('Enter também confirma; campo vazio tira o preço', async () => {
    const { campo, precos } = await abrir();
    const atacado = campo('Coleira Teste, Nº 02, preço Atacado');
    fireEvent.change(atacado, { target: { value: '' } });
    fireEvent.keyDown(atacado, { key: 'Enter' });
    expect(precos().precos['coleira-teste']['n-02']).toEqual({ lojista: 780 });
    expect(atacado).toHaveAccessibleDescription('Publicado: 6,90');
  });

  it('um texto que não é preço é apontado, e o preço guardado continua o de antes', async () => {
    const { campo, precos, central } = await abrir();
    const lojista = campo('Coleira Teste, Nº 02, preço Lojista');
    fireEvent.change(lojista, { target: { value: '7,805' } });
    fireEvent.blur(lojista);
    expect(lojista).toHaveAttribute('aria-invalid', 'true');
    expect(lojista).toHaveAccessibleDescription('Use um valor como 7,80.');
    expect(precos().precos['coleira-teste']['n-02'].lojista).toBe(780);
    expect(central.obter().alteracoes).toBe(0);
  });

  it('a busca acha pelo nome ou pela REF', async () => {
    await abrir();
    fireEvent.change(screen.getByLabelText('Buscar produto ou REF'), { target: { value: '1594' } });
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Coleira Teste']);
    expect(screen.getAllByLabelText(/, preço Lojista$/)).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Buscar produto ou REF'), { target: { value: 'nada disso' } });
    expect(screen.getByText('Nenhum item encontrado.')).toBeInTheDocument();
  });

  it('conta os itens sem preço e o filtro deixa só eles', async () => {
    await abrir();
    expect(screen.getByText('3 itens estão sem preço em alguma categoria.')).toBeInTheDocument();
    const filtro = screen.getByRole('button', { name: 'Só sem preço (3)' });
    fireEvent.click(filtro);
    expect(filtro).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByLabelText(/, preço Lojista$/).map((c) => c.getAttribute('aria-label'))).toEqual([
      'Bainha Teste, preço único, preço Lojista',
      'Coleira Teste, Nº 03, preço Lojista',
      'Coleira Teste, Nº 04, preço Lojista',
    ]);
  });

  it('avisa quando o Atacado fica maior que o Lojista, no topo e na linha, e o aviso some quando se corrige; publicar não é impedido', async () => {
    const { campo, central } = await abrir();
    expect(screen.queryByText(/maior que o de Lojista/)).not.toBeInTheDocument();
    expect(screen.queryByText('Atacado maior que o Lojista. Confira.')).not.toBeInTheDocument();
    const atacado = campo('Coleira Teste, Nº 02, preço Atacado');
    fireEvent.change(atacado, { target: { value: '8,10' } });
    fireEvent.keyDown(atacado, { key: 'Enter' });
    expect(screen.getByText('1 item está com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02. Confira antes de publicar.')).toBeInTheDocument();
    const linha = campo('Coleira Teste, Nº 02, preço Lojista').closest('li')!;
    expect(within(linha).getByText('Atacado maior que o Lojista. Confira.')).toBeInTheDocument();
    expect(screen.getAllByText('Atacado maior que o Lojista. Confira.')).toHaveLength(1);
    expect(central.obter().alteracoes).toBe(1);
    fireEvent.change(atacado, { target: { value: '7,80' } });
    fireEvent.keyDown(atacado, { key: 'Enter' });
    expect(screen.queryByText(/maior que o de Lojista/)).not.toBeInTheDocument();
    expect(screen.queryByText('Atacado maior que o Lojista. Confira.')).not.toBeInTheDocument();
  });

  it('a nota da linha é a descrição dos dois campos do tamanho, para o leitor de tela dizer o aviso ao confirmar o preço; ela some com a nota', async () => {
    const { campo } = await abrir();
    const atacado = campo('Coleira Teste, Nº 02, preço Atacado');
    const lojista = campo('Coleira Teste, Nº 02, preço Lojista');
    expect(atacado).not.toHaveAccessibleDescription(/Atacado maior que o Lojista/);
    fireEvent.change(atacado, { target: { value: '8,10' } });
    fireEvent.keyDown(atacado, { key: 'Enter' });
    expect(atacado).toHaveAccessibleDescription(/Atacado maior que o Lojista\. Confira\./);
    expect(lojista).toHaveAccessibleDescription(/Atacado maior que o Lojista\. Confira\./);
    expect(campo('Coleira Teste, Nº 03, preço Atacado')).not.toHaveAccessibleDescription(/Atacado maior/);
    fireEvent.change(atacado, { target: { value: '7,80' } });
    fireEvent.keyDown(atacado, { key: 'Enter' });
    expect(atacado).not.toHaveAccessibleDescription(/Atacado maior que o Lojista/);
  });

  it('o aviso no topo nomeia os 3 primeiros itens e conta os outros; cada linha continua marcada', async () => {
    const { campo } = await abrir();
    fireEvent.paste(campo('Cinto Teste, preço único, preço Lojista'), { clipboardData: { getData: () => '1,00\n1,00\n1,00\n1,00\n1,00' } });
    fireEvent.paste(campo('Cinto Teste, preço único, preço Atacado'), { clipboardData: { getData: () => '2,00\n2,00\n2,00\n2,00\n2,00' } });
    expect(
      screen.getByText('5 itens estão com o preço de Atacado maior que o de Lojista: Cinto Teste; Bainha Teste; Coleira Teste, Nº 02 e mais 2. Confira antes de publicar.'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Atacado maior que o Lojista. Confira.')).toHaveLength(5);
  });

  it('com "Só sem preço", o item que acabou de ficar completo continua na lista até o filtro ser refeito: o foco e o valor não somem', async () => {
    const { campo } = await abrir();
    const filtro = screen.getByRole('button', { name: 'Só sem preço (3)' });
    fireEvent.click(filtro);
    const lojista = campo('Bainha Teste, preço único, preço Lojista');
    const atacado = campo('Bainha Teste, preço único, preço Atacado');
    for (const [c, valor] of [[lojista, '7,80'], [atacado, '6,90']] as const) {
      c.focus();
      fireEvent.change(c, { target: { value: valor } });
      fireEvent.keyDown(c, { key: 'Enter' });
    }
    expect(screen.getByRole('button', { name: 'Só sem preço (2)' })).toBeInTheDocument();
    expect(campo('Bainha Teste, preço único, preço Atacado')).toBe(atacado);
    expect(atacado).toHaveValue('6,90');
    expect(document.activeElement).toBe(atacado);
    // Ligar o filtro de novo refaz a lista: o item completo sai.
    fireEvent.click(screen.getByRole('button', { name: 'Só sem preço (2)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Só sem preço (2)' }));
    expect(screen.queryByLabelText('Bainha Teste, preço único, preço Atacado')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Coleira Teste, Nº 03, preço Lojista')).toBeInTheDocument();
  });

  it('colar uma coluna do Excel preenche o campo e os de baixo, e diz quantos foram colados', async () => {
    const { campo, precos } = await abrir();
    fireEvent.paste(campo('Bainha Teste, preço único, preço Atacado'), { clipboardData: { getData: () => '45,00\r\n7,10\r\n7,50\r\n' } });
    expect(precos().precos['bainha-teste'][ITEM_UNICO]).toEqual({ atacado: 4500 });
    expect(precos().precos['coleira-teste']['n-02']).toEqual({ lojista: 780, atacado: 710 });
    expect(precos().precos['coleira-teste']['n-03']).toEqual({ atacado: 750 });
    expect(screen.getByRole('status')).toHaveTextContent('3 preços colados em Atacado.');
  });

  it('colagem que passa do fim da lista avisa o que sobrou; linha que não é preço não cola nada', async () => {
    const { campo, precos } = await abrir();
    fireEvent.paste(campo('Coleira Teste, Nº 04, preço Lojista'), { clipboardData: { getData: () => '9,10\n9,60\n10,40' } });
    expect(screen.getByRole('status')).toHaveTextContent('1 preço colado em Lojista. 2 linhas sobraram: a lista acabou antes.');
    const antes = precos();
    const bainha = campo('Bainha Teste, preço único, preço Lojista');
    fireEvent.paste(bainha, { clipboardData: { getData: () => '45,00\nNº 02\n7,80' } });
    expect(precos()).toEqual(antes);
    expect(bainha).toHaveAccessibleDescription('A linha 2 do que foi colado não é um preço. Nada foi colado.');
  });

  it('"Descartar alterações dos preços" volta aos publicados, depois de confirmar', async () => {
    const { campo, precos, central } = await abrir();
    expect(screen.queryByRole('button', { name: 'Descartar alterações dos preços' })).not.toBeInTheDocument();
    const lojista = campo('Coleira Teste, Nº 02, preço Lojista');
    fireEvent.change(lojista, { target: { value: '9' } });
    fireEvent.blur(lojista);
    fireEvent.click(screen.getByRole('button', { name: 'Descartar alterações dos preços' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Descartar as alterações dos preços?' })).getByRole('button', { name: 'Descartar' }));
    expect(precos()).toEqual(PUBLICADOS);
    expect(central.obter().alteracoes).toBe(0);
    expect(lojista).toHaveValue('7,80');
  });
});
