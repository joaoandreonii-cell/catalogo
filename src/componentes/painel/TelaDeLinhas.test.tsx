// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErroDeFoto, type FotoReduzida } from '@/lib/painel/fotos';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { renderizarNoPainel } from './teste-central';
import { TelaDeLinhas } from './TelaDeLinhas';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/linhas' }));

const reduzida = (): FotoReduzida => ({ bytes: new Blob(['jpeg reduzido'], { type: 'image/jpeg' }), largura: 1200, altura: 900, qualidade: 0.85 });
const jpg = (nome = 'abertura.jpg') => new File(['bytes originais'], nome, { type: 'image/jpeg' });

async function abrir(reduzirFoto: (arquivo: Blob) => Promise<FotoReduzida> = async () => reduzida()) {
  const painel = await renderizarNoPainel(<TelaDeLinhas reduzirFoto={reduzirFoto} />);
  const linha = (nome: RegExp | string) => within(screen.getByRole('region', { name: nome }));
  const dados = () => painel.central.obter().conteudo!;
  return { ...painel, linha, dados };
}

describe('TelaDeLinhas: as linhas (spec §9.2)', () => {
  it('mostra as linhas na ordem do site, cada uma com as suas categorias, e marca as "em breve"', async () => {
    await abrir();
    const nomes = screen.getAllByRole('region').map((r) => r.getAttribute('aria-labelledby'));
    expect(nomes).toEqual(['linha-profissional-titulo', 'linha-pet-titulo', 'linha-pecuaria-titulo']);
    expect(screen.getByRole('heading', { name: 'Linhas e categorias' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: /^Linha Pecuária/ })).getAllByText('Em breve')[0]).toBeInTheDocument();
    const profissional = within(screen.getByRole('region', { name: /^Linha Profissional/ }));
    expect(profissional.getAllByLabelText('Nome da categoria').map((i) => (i as HTMLInputElement).value)).toEqual(['Cintos para Carpinteiro', 'Bainhas para Facão']);
  });

  it('não há botão para criar nem excluir linhas', async () => {
    await abrir();
    expect(screen.queryByRole('button', { name: /nova linha|adicionar linha|excluir a linha/i })).toBeNull();
  });

  it('renomear a linha muda só o arquivo de linhas; o id não muda', async () => {
    const { linha, central, dados } = await abrir();
    const pet = linha(/^Linha Pet/);
    expect(pet.getByText('Id: pet (não muda)')).toBeInTheDocument();
    fireEvent.change(pet.getByLabelText('Nome da linha'), { target: { value: 'Linha Pet e Cia' } });
    expect(dados().linhas.find((l) => l.id === 'pet')).toMatchObject({ id: 'pet', nome: 'Linha Pet e Cia' });
    expect(central.obter().alteracoes).toBe(1);
    expect(Object.keys(central.obter().rascunho!.globais)).toEqual(['linhas']);
  });

  it('um nome vazio é apontado na hora (e a publicação o recusaria)', async () => {
    const { linha } = await abrir();
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Nome da linha'), { target: { value: '  ' } });
    expect(pet.getByLabelText('Nome da linha')).toHaveAttribute('aria-invalid', 'true');
    expect(pet.getByText('O nome é obrigatório.')).toBeInTheDocument();
  });

  it('muda o texto de abertura e o "em breve"', async () => {
    const { linha, dados } = await abrir();
    const pecuaria = linha(/^Linha Pecuária/);
    fireEvent.change(pecuaria.getByLabelText(/^Texto de abertura/), { target: { value: 'Chegando no ano que vem.' } });
    fireEvent.click(pecuaria.getByLabelText(/^Em breve/));
    expect(dados().linhas.find((l) => l.id === 'pecuaria')).toMatchObject({ abertura: 'Chegando no ano que vem.', emBreve: false });
  });

  it('subir e descer trocam a ordem; a primeira não sobe e a última não desce', async () => {
    const { dados } = await abrir();
    expect(screen.getByRole('button', { name: 'Subir a linha Linha Profissional' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Descer a linha Linha Pecuária' })).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Descer a linha Linha Profissional' }));
    expect(Object.fromEntries(dados().linhas.map((l) => [l.id, l.ordem]))).toEqual({ profissional: 2, pet: 1, pecuaria: 3 });
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-labelledby'))).toEqual(['linha-pet-titulo', 'linha-profissional-titulo', 'linha-pecuaria-titulo']);
    fireEvent.click(screen.getByRole('button', { name: 'Subir a linha Linha Profissional' }));
    expect(dados().linhas.find((l) => l.id === 'profissional')!.ordem).toBe(1);
  });
});

describe('TelaDeLinhas: a foto de abertura', () => {
  it('escolhe entre as fotos dos produtos da linha, e tira a foto', async () => {
    const { linha, dados } = await abrir();
    const profissional = linha(/^Linha Profissional/);
    const escolha = profissional.getByLabelText(/^Escolher entre as fotos dos produtos/);
    expect(within(escolha).getAllByRole('option').map((o) => o.textContent)).toEqual(['Nenhuma', 'Bainha Teste, foto 1', 'Cinto Teste, foto 1']);
    expect(profissional.getByText('Sem foto de abertura')).toBeInTheDocument();
    fireEvent.change(escolha, { target: { value: 'bainha-teste-22222222.jpg' } });
    expect(dados().linhas.find((l) => l.id === 'profissional')!.fotoAbertura).toBe('bainha-teste-22222222.jpg');
    expect(profissional.getByRole('img', { name: 'Foto de abertura da Linha Profissional' })).toBeInTheDocument();
    fireEvent.click(profissional.getByRole('button', { name: 'Tirar a foto de abertura' }));
    expect(dados().linhas.find((l) => l.id === 'profissional')!.fotoAbertura).toBeNull();
    expect(profissional.getByRole('button', { name: 'Tirar a foto de abertura' })).toBeDisabled();
  });

  it('enviar outra foto reduz, guarda os bytes no rascunho e passa a ser a foto de abertura', async () => {
    const reduzir = vi.fn(async () => reduzida());
    const { linha, dados, central } = await abrir(reduzir);
    const pet = linha(/^Linha Pet/);
    const arquivo = jpg();
    fireEvent.change(pet.getByLabelText('Enviar outra foto'), { target: { files: [arquivo] } });
    await waitFor(() => expect(dados().linhas.find((l) => l.id === 'pet')!.fotoAbertura).not.toBeNull());
    expect(reduzir).toHaveBeenCalledWith(arquivo);
    const nome = dados().linhas.find((l) => l.id === 'pet')!.fotoAbertura!;
    expect(nome).toMatch(/^pet-[0-9a-f]{8}\.jpg$/);
    expect(await central.obter().rascunho!.fotos[nome].text()).toBe('jpeg reduzido');
    expect(central.obter().alteracoes).toBe(2);
    expect(within(pet.getByLabelText(/^Escolher entre as fotos dos produtos/)).getByRole('option', { name: 'Foto enviada para esta linha' })).toBeInTheDocument();
    expect(pet.queryByRole('status')).toBeNull();
  });

  it('uma foto que não dá para preparar mostra o motivo e não muda a linha', async () => {
    const { linha, dados, central } = await abrir(async () => {
      throw new ErroDeFoto('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
    });
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Enviar outra foto'), { target: { files: [new File(['x'], 'x.txt', { type: 'text/plain' })] } });
    expect(await pet.findByRole('alert')).toHaveTextContent('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
    expect(dados().linhas.find((l) => l.id === 'pet')!.fotoAbertura).toBeNull();
    expect(central.obter().alteracoes).toBe(0);
  });
});

describe('TelaDeLinhas: as categorias', () => {
  it('renomeia uma categoria sem mudar o id', async () => {
    const { linha, dados, central } = await abrir();
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Nome da categoria'), { target: { value: 'Coleiras e Guias' } });
    expect(dados().categorias.find((c) => c.id === 'coleiras')).toMatchObject({ id: 'coleiras', nome: 'Coleiras e Guias' });
    expect(central.obter().alteracoes).toBe(1);
    expect(pet.getByText(/Id: coleiras \(não muda\)/)).toBeInTheDocument();
  });

  it('cria uma categoria no fim da linha; o botão só vale com um nome', async () => {
    const { linha, dados } = await abrir();
    const pet = linha(/^Linha Pet/);
    expect(pet.getByRole('button', { name: 'Adicionar categoria' })).toBeDisabled();
    fireEvent.change(pet.getByLabelText('Nova categoria da Linha Pet'), { target: { value: 'Guias Reforçadas' } });
    fireEvent.click(pet.getByRole('button', { name: 'Adicionar categoria' }));
    expect(dados().categorias.find((c) => c.id === 'guias-reforcadas')).toEqual({ id: 'guias-reforcadas', linha: 'pet', nome: 'Guias Reforçadas', ordem: 2 });
    expect(pet.getByLabelText('Nova categoria da Linha Pet')).toHaveValue('');
    expect(pet.getAllByLabelText('Nome da categoria').map((i) => (i as HTMLInputElement).value)).toEqual(['Coleiras', 'Guias Reforçadas']);
  });

  it('ordena dentro da linha com ↑ ↓', async () => {
    const { linha, dados } = await abrir();
    expect(screen.getByRole('button', { name: 'Subir a categoria Cintos para Carpinteiro' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Descer a categoria Bainhas para Facão' })).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Descer a categoria Cintos para Carpinteiro' }));
    expect(Object.fromEntries(dados().categorias.map((c) => [c.id, c.ordem]))).toEqual({ 'cintos-carpinteiro': 2, bainhas: 1, coleiras: 1 });
    expect(linha(/^Linha Profissional/).getAllByLabelText('Nome da categoria').map((i) => (i as HTMLInputElement).value)).toEqual(['Bainhas para Facão', 'Cintos para Carpinteiro']);
  });

  it('com produto, a categoria não pode ser excluída nem trocar de linha, e diz por quê', async () => {
    const { linha } = await abrir();
    const pet = linha(/^Linha Pet/);
    expect(pet.getByRole('button', { name: 'Excluir a categoria Coleiras' })).toBeDisabled();
    expect(pet.getByLabelText('Linha de Coleiras')).toBeDisabled();
    expect(pet.getByText(/1 produto: para trocar a linha ou excluir, mova o produto para outra categoria antes/)).toBeInTheDocument();
  });

  it('uma categoria vazia muda de linha (indo para o fim dela) e é excluída depois de confirmar', async () => {
    const { linha, dados, central } = await abrir();
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Nova categoria da Linha Pet'), { target: { value: 'Vazia' } });
    fireEvent.click(pet.getByRole('button', { name: 'Adicionar categoria' }));
    fireEvent.change(pet.getByLabelText('Linha de Vazia'), { target: { value: 'pecuaria' } });
    expect(dados().categorias.find((c) => c.id === 'vazia')).toMatchObject({ linha: 'pecuaria', ordem: 1 });
    const pecuaria = linha(/^Linha Pecuária/);
    fireEvent.click(pecuaria.getByRole('button', { name: 'Excluir a categoria Vazia' }));
    const dialogo = screen.getByRole('dialog', { name: 'Excluir a categoria "Vazia"?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(dados().categorias.some((c) => c.id === 'vazia')).toBe(true);
    fireEvent.click(pecuaria.getByRole('button', { name: 'Excluir a categoria Vazia' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Excluir a categoria "Vazia"?' })).getByRole('button', { name: 'Excluir categoria' }));
    expect(dados().categorias.some((c) => c.id === 'vazia')).toBe(false);
    expect(central.obter().alteracoes).toBe(0);
  });

  it('o nome de uma categoria apagado é apontado na hora', async () => {
    const { linha } = await abrir();
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Nome da categoria'), { target: { value: '' } });
    expect(pet.getByLabelText('Nome da categoria')).toHaveAttribute('aria-invalid', 'true');
    expect(pet.getByText('O nome é obrigatório.')).toBeInTheDocument();
  });

  it('o que foi criado aqui vai no mesmo envio das outras alterações', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await renderizarNoPainel(<TelaDeLinhas />, { servidor });
    const pet = within(screen.getByRole('region', { name: /^Linha Pet/ }));
    fireEvent.change(pet.getByLabelText('Nova categoria da Linha Pet'), { target: { value: 'Peitorais' } });
    fireEvent.click(pet.getByRole('button', { name: 'Adicionar categoria' }));
    expect(central.obter().alteracoes).toBe(1);
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    const categorias: { id: string; linha: string }[] = JSON.parse(servidor.github.texto('content/categorias.json')!);
    expect(categorias.find((c) => c.id === 'peitorais')).toMatchObject({ linha: 'pet' });
    expect(servidor.github.historico()[0].mensagem).toBe('Painel: altera Categorias');
  });
});
