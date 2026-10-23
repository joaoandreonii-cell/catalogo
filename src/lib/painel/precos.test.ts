import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { serializarJson } from '../conteudo/serializar';
import { CAMINHO_DOS_PRECOS, ITEM_UNICO, PRECOS_VAZIOS, type Precos } from '../precos/esquema';
import { comPreco } from '../precos/operacoes';
import { lerBase } from './base';
import { editarPrecos } from './globais';
import { mensagemAutomatica, montarPedido } from './pedido';
import { contarAlteracoes, descartarItem, excluirProduto, itensAlterados, precosDeTrabalho, rascunhoVazio } from './rascunho';
import { reconciliar } from './reconciliar';
import { baseDeConteudo, estadoDeConteudo, evoluirBase } from './teste-painel';

const PUBLICADOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } },
  },
};

const comPrecos = () => baseDeConteudo(conteudoExemplo(), 'a'.repeat(40), PUBLICADOS);
const trocar = (produtoId: string, chave: string, categoria: 'lojista' | 'atacado', centavos: number | null) =>
  editarPrecos((precos) => comPreco(precos, produtoId, chave, categoria, centavos));

describe('lerBase com preços', () => {
  it('sem content/precos.json, nenhum item tem preço', () => {
    expect(baseDeConteudo().precos).toEqual(PRECOS_VAZIOS);
  });

  it('lê os preços publicados', () => {
    expect(comPrecos().precos).toEqual(PUBLICADOS);
  });

  it('preço fora do esquema ou de item que não existe: o painel não abre o catálogo, como o build recusaria', () => {
    const quebrado = lerBase(estadoDeConteudo(conteudoExemplo(), 'a'.repeat(40), { precos: { 'coleira-teste': { 'n-02': { lojista: 7.8 } } } }));
    expect(quebrado.base).toBeNull();
    expect(quebrado.problemas.map((p) => p.caminho)).toEqual(['precos.json → precos.coleira-teste.n-02.lojista']);
    const orfao = lerBase(estadoDeConteudo(conteudoExemplo(), 'a'.repeat(40), { precos: { 'guia-teste': { [ITEM_UNICO]: { lojista: 1 } } } }));
    expect(orfao.base).toBeNull();
    expect(orfao.problemas).toEqual([{ nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um produto que não existe: guia-teste' }]);
  });
});

describe('preços no rascunho', () => {
  it('um preço novo é uma alteração "Preços"; o arquivo é criado quando ainda não existe', () => {
    const base = baseDeConteudo();
    const r = trocar('coleira-teste', 'n-03', 'lojista', 840)(rascunhoVazio(base), base);
    expect(itensAlterados(base, r)).toEqual([{ caminho: CAMINHO_DOS_PRECOS, tipo: 'global', acao: 'gravar', rotulo: 'Preços', novo: true }]);
    expect(mensagemAutomatica(base, r)).toBe('Painel: cria Preços');
    expect(mensagemAutomatica(comPrecos(), trocar('coleira-teste', 'n-03', 'lojista', 840)(rascunhoVazio(comPrecos()), comPrecos()))).toBe('Painel: altera Preços');
    const pedido = montarPedido(base, r, {});
    expect(pedido.arquivos).toEqual([
      { caminho: CAMINHO_DOS_PRECOS, acao: 'gravar', texto: serializarJson({ precos: { 'coleira-teste': { 'n-03': { lojista: 840 } } } }), shaOriginal: null },
    ]);
  });

  it('cem preços mudados continuam sendo uma alteração só (um arquivo)', () => {
    const base = comPrecos();
    let r = rascunhoVazio(base);
    for (const chave of ['n-02', 'n-03', 'n-04']) r = trocar('coleira-teste', chave, 'atacado', 500)(r, base);
    expect(contarAlteracoes(base, r)).toBe(1);
  });

  it('voltar ao preço publicado tira a alteração', () => {
    const base = comPrecos();
    const mudado = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    const voltou = trocar('coleira-teste', 'n-02', 'lojista', 780)(mudado, base);
    expect(itensAlterados(base, voltou)).toEqual([]);
  });

  it('o arquivo publicado leva o SHA que o painel viu quando o preço foi mexido', () => {
    const base = comPrecos();
    const r = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    const [arquivo] = montarPedido(base, r, {}).arquivos;
    expect(arquivo.shaOriginal).toBe(base.arquivos[CAMINHO_DOS_PRECOS]);
  });

  it('excluir um produto com preço tira o preço dele na mesma publicação, sem a pessoa mexer nos preços', () => {
    const base = comPrecos();
    const r = excluirProduto(rascunhoVazio(base), base, 'cinto-teste');
    expect(itensAlterados(base, r).map((i) => i.rotulo)).toEqual(['Cinto Teste', 'Preços', 'cinto-teste-11111111.jpg']);
    const precos = montarPedido(base, r, {}).arquivos.find((a) => a.caminho === CAMINHO_DOS_PRECOS)!;
    expect(precos).toEqual({
      caminho: CAMINHO_DOS_PRECOS,
      acao: 'gravar',
      texto: serializarJson({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } } } }),
      shaOriginal: base.arquivos[CAMINHO_DOS_PRECOS],
    });
  });

  it('desfazer a exclusão devolve o preço que a pessoa tinha digitado', () => {
    const base = comPrecos();
    let r = trocar('cinto-teste', ITEM_UNICO, 'lojista', 9500)(rascunhoVazio(base), base);
    r = excluirProduto(r, base, 'cinto-teste');
    expect(precosDeTrabalho(base, r).precos['cinto-teste']).toBeUndefined();
    r = descartarItem(r, base, 'content/produtos/cinto-teste.json');
    expect(precosDeTrabalho(base, r).precos['cinto-teste']).toEqual({ [ITEM_UNICO]: { lojista: 9500, atacado: 7900 } });
  });

  it('"Descartar" nos preços volta aos publicados', () => {
    const base = comPrecos();
    const r = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    expect(itensAlterados(base, descartarItem(r, base, CAMINHO_DOS_PRECOS))).toEqual([]);
  });
});

describe('reconciliar preços', () => {
  it('outra publicação mudou os preços enquanto eu mexia: conflito "Preços"', () => {
    const base = comPrecos();
    const r = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    const nova = evoluirBase(base, { precos: comPreco(PUBLICADOS, 'coleira-teste', 'n-02', 'lojista', 820), alterados: [CAMINHO_DOS_PRECOS] });
    expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: CAMINHO_DOS_PRECOS, tipo: 'global', rotulo: 'Preços', motivo: 'alterado', minha: 'gravar' }]);
  });

  it('a outra publicação já tem os meus preços: sai do rascunho como já publicado', () => {
    const base = comPrecos();
    const r = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    const nova = evoluirBase(base, { precos: comPreco(PUBLICADOS, 'coleira-teste', 'n-02', 'lojista', 800), alterados: [CAMINHO_DOS_PRECOS] });
    const { conflitos, jaPublicados, rascunho } = reconciliar(r, nova);
    expect(conflitos).toEqual([]);
    expect(jaPublicados).toEqual(['Preços']);
    expect(itensAlterados(nova, rascunho)).toEqual([]);
  });
});
