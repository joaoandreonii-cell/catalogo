// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroDeFoto, type FotoReduzida } from '@/lib/painel/fotos';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

const jpg = (nome = 'foto.jpg') => new File(['bytes originais'], nome, { type: 'image/jpeg' });
const reduzida = (): FotoReduzida => ({ bytes: new Blob(['jpeg reduzido'], { type: 'image/jpeg' }), largura: 1200, altura: 900, qualidade: 0.85 });

async function abrir(reduzirFoto: (arquivo: Blob) => Promise<FotoReduzida> = async () => reduzida(), id = 'coleira-teste') {
  busca = `id=${id}`;
  const painel = await renderizarNoPainel(<EditorDeProduto reduzirFoto={reduzirFoto} />);
  const fotos = () => within(screen.getByRole('region', { name: 'Fotos' }));
  const produto = () => painel.central.obter().conteudo!.produtos.find((p) => p.id === id)!;
  const escolher = (...arquivos: File[]) => fireEvent.change(fotos().getByLabelText('Escolher fotos'), { target: { files: arquivos } });
  return { ...painel, fotos, produto, escolher };
}

describe('SecaoFotos (spec §9.4)', () => {
  it('lista as fotos com o texto alternativo, e a primeira é a capa', async () => {
    const { fotos } = await abrir();
    expect(fotos().getByLabelText('Texto alternativo da foto 1')).toHaveValue('Coleira de teste');
    expect(fotos().getByText('Capa')).toBeInTheDocument();
    expect(fotos().queryByText(/Nova, ainda não publicada/)).toBeNull();
  });

  it('sem fotos, diz que o produto precisa de uma', async () => {
    const { fotos, produto, central } = await abrir();
    fireEvent.click(fotos().getByRole('button', { name: 'Remover a foto 1' }));
    expect(produto().fotos).toEqual([]);
    expect(fotos().getByText(/Nenhuma foto ainda/)).toBeInTheDocument();
    expect(central.obter().alteracoes).toBe(2);
  });

  describe('adicionar', () => {
    it('escolher um arquivo reduz a foto e a põe no produto, com nome novo, texto alternativo de partida e os bytes no rascunho', async () => {
      const reduzir = vi.fn(async () => reduzida());
      const { escolher, fotos, produto, central } = await abrir(reduzir);
      const arquivo = jpg('minha-foto.jpg');
      escolher(arquivo);
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      expect(reduzir).toHaveBeenCalledWith(arquivo);
      const nova = produto().fotos[1];
      expect(nova.arquivo).toMatch(/^coleira-teste-[0-9a-f]{8}\.jpg$/);
      expect(nova).toMatchObject({ alt: 'Coleira Teste, foto 2', pontos: [] });
      expect(await central.obter().rascunho!.fotos[nova.arquivo].text()).toBe('jpeg reduzido');
      expect(central.obter().alteracoes).toBe(2);
      expect(fotos().getByLabelText('Texto alternativo da foto 2')).toHaveValue('Coleira Teste, foto 2');
      expect(fotos().getByText('Nova, ainda não publicada')).toBeInTheDocument();
      expect(fotos().queryByRole('status')).toBeNull();
    });

    it('várias fotos de uma vez entram na ordem em que foram escolhidas, uma de cada vez', async () => {
      const ordem: string[] = [];
      const reduzir = vi.fn(async (arquivo: Blob) => {
        ordem.push((arquivo as File).name);
        return reduzida();
      });
      const { escolher, produto } = await abrir(reduzir);
      escolher(jpg('a.jpg'), jpg('b.jpg'), jpg('c.jpg'));
      await waitFor(() => expect(produto().fotos).toHaveLength(4));
      expect(ordem).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
      expect(produto().fotos.map((f) => f.alt)).toEqual(['Coleira de teste', 'Coleira Teste, foto 2', 'Coleira Teste, foto 3', 'Coleira Teste, foto 4']);
      expect(new Set(produto().fotos.map((f) => f.arquivo)).size).toBe(4);
    });

    it('enquanto reduz, avisa qual arquivo está sendo preparado', async () => {
      let liberar!: () => void;
      const { escolher, fotos, produto } = await abrir(() => new Promise((resolver) => (liberar = () => resolver(reduzida()))));
      escolher(jpg('devagar.jpg'));
      expect(await fotos().findByRole('status')).toHaveTextContent('Preparando devagar.jpg…');
      liberar();
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      expect(fotos().queryByRole('status')).toBeNull();
    });

    it('uma foto que não dá para usar mostra o motivo, não entra no produto, e o aviso pode ser fechado', async () => {
      const reduzir = vi.fn().mockRejectedValueOnce(new ErroDeFoto('Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.'));
      reduzir.mockResolvedValue(reduzida());
      const { escolher, fotos, produto } = await abrir(reduzir);
      escolher(jpg('iphone.heic'), jpg('boa.jpg'));
      const alerta = await fotos().findByRole('alert');
      expect(alerta).toHaveTextContent('iphone.heic: Este navegador não consegue abrir esta foto');
      await waitFor(() => expect(produto().fotos).toHaveLength(2)); // a boa entrou
      fireEvent.click(within(alerta).getByRole('button', { name: 'Fechar aviso' }));
      expect(fotos().queryByRole('alert')).toBeNull();
    });

    it('um erro inesperado também vira mensagem em português', async () => {
      const { escolher, fotos, produto } = await abrir(async () => {
        throw new Error('canvas quebrou');
      });
      escolher(jpg());
      expect(await fotos().findByRole('alert')).toHaveTextContent('Não foi possível preparar esta foto. Tente de novo ou use outra.');
      expect(produto().fotos).toHaveLength(1);
    });

    it('soltar arquivos na área também adiciona', async () => {
      const { fotos, produto } = await abrir();
      const area = fotos().getByText(/Arraste as fotos para cá/).parentElement!;
      fireEvent.dragOver(area);
      expect(area.className).toContain('border-marinho');
      fireEvent.drop(area, { dataTransfer: { files: [jpg('arrastada.jpg')] } });
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
    });

    it('tem uma entrada que abre a câmera do celular, e a lista de arquivos é zerada para poder escolher o mesmo arquivo de novo', async () => {
      const { fotos, escolher } = await abrir();
      expect(fotos().getByLabelText('Tirar foto')).toHaveAttribute('capture', 'environment');
      expect(fotos().getByLabelText('Escolher fotos')).toHaveAttribute('accept', 'image/*');
      expect(fotos().getByLabelText('Escolher fotos')).toHaveAttribute('multiple');
      escolher(jpg());
      expect((fotos().getByLabelText('Escolher fotos') as HTMLInputElement).value).toBe('');
    });
  });

  describe('ordem, texto e remoção', () => {
    it('o texto alternativo vai para o rascunho', async () => {
      const { fotos, produto } = await abrir();
      fireEvent.change(fotos().getByLabelText('Texto alternativo da foto 1'), { target: { value: 'Coleira azul de couro' } });
      expect(produto().fotos[0].alt).toBe('Coleira azul de couro');
    });

    it('sobe e desce fotos: a capa muda, e o foco acompanha a foto', async () => {
      const { escolher, fotos, produto } = await abrir();
      escolher(jpg());
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      const [primeira, segunda] = produto().fotos.map((f) => f.arquivo);
      const subir = fotos().getByRole('button', { name: 'Subir a foto 2' });
      subir.focus();
      fireEvent.click(subir);
      expect(produto().fotos.map((f) => f.arquivo)).toEqual([segunda, primeira]);
      expect(document.activeElement).toBe(subir);
      expect(subir).toHaveAccessibleName('Subir a foto 1');
      expect(subir).toHaveAttribute('aria-disabled', 'true');
    });

    it('remover uma foto nova joga fora os bytes e deixa de contar; remover uma publicada manda apagar o arquivo', async () => {
      const { escolher, fotos, produto, central } = await abrir();
      escolher(jpg());
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      expect(central.obter().alteracoes).toBe(2);
      fireEvent.click(fotos().getByRole('button', { name: 'Remover a foto 2' }));
      expect(central.obter().alteracoes).toBe(0);
      expect(central.obter().rascunho?.fotos).toEqual({});

      escolher(jpg());
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      fireEvent.click(fotos().getByRole('button', { name: 'Remover a foto 1' }));
      // O produto, a foto nova (gravar) e a publicada, que vira "apagar".
      expect(central.obter().alteracoes).toBe(3);
      expect(central.obter().rascunho && Object.keys(central.obter().rascunho!.fotos)).toHaveLength(1);
    });
  });

  describe('a variante que a foto mostra', () => {
    it('com eixo principal, a foto escolhe o valor que mostra; "O produto todo" desfaz a ligação', async () => {
      const { fotos, produto, central } = await abrir();
      const campo = () => fotos().getByLabelText('A foto 1 mostra');
      expect(campo()).toHaveValue('');
      expect(within(campo()).getAllByRole('option').map((o) => o.textContent)).toEqual(['O produto todo', 'Nº 02 · Ref. 1593', 'Nº 03 · Ref. 1594', 'Nº 04 · Ref. 1595']);
      fireEvent.change(campo(), { target: { value: 'n-03' } });
      expect(produto().fotos[0].variante).toBe('n-03');
      expect(campo()).toHaveValue('n-03');
      expect(central.obter().alteracoes).toBe(1);
      fireEvent.change(campo(), { target: { value: '' } });
      expect(produto().fotos[0]).not.toHaveProperty('variante');
      expect(central.obter().alteracoes).toBe(0);
    });

    it('produto sem grade não tem o que escolher', async () => {
      const { fotos } = await abrir(undefined, 'cinto-teste');
      expect(fotos().queryByLabelText('A foto 1 mostra')).toBeNull();
    });
  });
});
