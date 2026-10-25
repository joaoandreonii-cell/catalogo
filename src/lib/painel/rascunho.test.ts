import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Conteudo, Produto } from '../conteudo/esquemas';
import {
  caminhoDaFoto,
  caminhoDoProduto,
  caminhoGlobal,
  conteudoDeTrabalho,
  contarAlteracoes,
  definirGlobal,
  definirProduto,
  descartarItem,
  estaVazio,
  excluirProduto,
  fotosEmUso,
  fotosOrfas,
  guardarFoto,
  igualJson,
  produtoAtual,
  itensAlterados,
  manterMinha,
  rascunhoVazio,
  type Rascunho,
} from './rascunho';
import { baseDeConteudo } from './teste-painel';
import { validarTrabalho } from './validar';

const AGORA = new Date('2026-10-03T12:00:00Z');
const foto = (arquivo: string) => ({ arquivo, alt: `Foto ${arquivo}`, pontos: [] });
const bytes = (texto = 'foto') => new Blob([texto]);

function cenario() {
  const base = baseDeConteudo();
  return { base, vazio: rascunhoVazio(base, AGORA), coleira: base.conteudo.produtos.find((p) => p.id === 'coleira-teste')! };
}

describe('rascunho', () => {
  it('começa vazio, ligado ao commit da base', () => {
    const { base, vazio } = cenario();
    expect(vazio).toEqual({ versao: 1, baseSha: base.sha, iniciadoEm: '2026-10-03T12:00:00.000Z', produtos: {}, globais: {}, fotos: {}, shaOriginal: {} });
    expect(estaVazio(vazio)).toBe(true);
    expect(contarAlteracoes(base, vazio)).toBe(0);
    expect(conteudoDeTrabalho(base, vazio)).toEqual(base.conteudo);
  });

  it('um rascunho guardado antes de o slogan existir abre com o slogan vazio (o IndexedDB não passa pelo esquema)', () => {
    const { base, vazio } = cenario();
    const { slogan: _semSlogan, ...lojaAntiga } = base.conteudo.config.loja;
    const antigo = { ...vazio, globais: { config: { ...base.conteudo.config, loja: lojaAntiga } } } as unknown as Rascunho;
    expect(conteudoDeTrabalho(base, antigo).config.loja.slogan).toBe('');
    // Com o slogan preenchido, o config do rascunho segue como está.
    const novo = definirGlobal(vazio, base, 'config', { ...base.conteudo.config, loja: { ...base.conteudo.config.loja, slogan: 'Outro slogan' } });
    expect(conteudoDeTrabalho(base, novo).config.loja.slogan).toBe('Outro slogan');
  });

  it('um rascunho guardado antes da razão social e do CNPJ da loja (fase 8b2) abre com os dois vazios', () => {
    const { base, vazio } = cenario();
    const { razaoSocial: _semRazao, cnpj: _semCnpj, ...lojaAntiga } = base.conteudo.config.loja;
    const antigo = { ...vazio, globais: { config: { ...base.conteudo.config, loja: lojaAntiga } } } as unknown as Rascunho;
    expect(conteudoDeTrabalho(base, antigo).config.loja).toMatchObject({ razaoSocial: '', cnpj: '', slogan: base.conteudo.config.loja.slogan });
  });

  it('um rascunho guardado antes de a foto poder ser ligada a uma variante abre com a foto do produto todo, sem erro', () => {
    const conteudo = conteudoExemplo();
    const publicada = conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    publicada.fotos = [{ ...publicada.fotos[0], variante: 'n-03' }];
    const base = baseDeConteudo(conteudo);
    // O IndexedDB devolve o produto como foi gravado na fase 7a: as fotos sem o campo `variante`.
    const antigo: Rascunho = {
      ...rascunhoVazio(base, AGORA),
      produtos: { 'coleira-teste': { ...publicada, nome: 'Coleira Velha', fotos: [{ arquivo: publicada.fotos[0].arquivo, alt: publicada.fotos[0].alt, pontos: [] }] } },
    };
    const foto = conteudoDeTrabalho(base, antigo).produtos.find((p) => p.id === 'coleira-teste')!.fotos[0];
    expect(foto).not.toHaveProperty('variante');
    expect(validarTrabalho(base, antigo).filter((p) => p.nivel === 'erro')).toEqual([]);
  });

  it('alterar um produto guarda só ele, com o SHA que o painel viu, e não mexe na base', () => {
    const { base, vazio, coleira } = cenario();
    const r = definirProduto(vazio, base, { ...coleira, nome: 'Coleira Nova' });
    expect(Object.keys(r.produtos)).toEqual(['coleira-teste']);
    expect(r.shaOriginal).toEqual({ [caminhoDoProduto('coleira-teste')]: base.arquivos[caminhoDoProduto('coleira-teste')] });
    expect(conteudoDeTrabalho(base, r).produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Nova');
    expect(base.conteudo.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Teste');
    expect(vazio.produtos).toEqual({});
    expect(contarAlteracoes(base, r)).toBe(1);
  });

  it('voltar a ficar igual ao publicado tira o arquivo do rascunho, mesmo com as chaves em outra ordem', () => {
    const { base, vazio, coleira } = cenario();
    const alterado = definirProduto(vazio, base, { ...coleira, nome: 'Outro' });
    const reordenado = Object.fromEntries(Object.entries(coleira).reverse()) as Produto;
    expect(Object.keys(reordenado)[0]).toBe('revisar');
    const r = definirProduto(alterado, base, reordenado);
    expect(estaVazio(r)).toBe(true);
    expect(r.shaOriginal).toEqual({});
  });

  it('o SHA original é o da primeira alteração; "manter a minha" o troca pelo do catálogo novo', () => {
    const { base, vazio, coleira } = cenario();
    const um = definirProduto(vazio, base, { ...coleira, nome: 'Um' });
    const novaBase = { ...base, arquivos: { ...base.arquivos, [caminhoDoProduto('coleira-teste')]: 'f'.repeat(40) } };
    const dois = definirProduto(um, novaBase, { ...coleira, nome: 'Dois' });
    expect(dois.shaOriginal[caminhoDoProduto('coleira-teste')]).toBe(base.arquivos[caminhoDoProduto('coleira-teste')]);
    const mantida = manterMinha(dois, novaBase, caminhoDoProduto('coleira-teste'));
    expect(mantida.shaOriginal[caminhoDoProduto('coleira-teste')]).toBe('f'.repeat(40));
    expect(mantida.produtos['coleira-teste']?.nome).toBe('Dois');
  });

  it('um produto novo leva shaOriginal null; excluí-lo antes de publicar apaga todo vestígio', () => {
    const { base, vazio } = cenario();
    const novo = produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos: [foto('guia-nova-1a2b3c4d.jpg')] });
    const r = definirProduto(vazio, base, novo);
    expect(r.shaOriginal).toEqual({ [caminhoDoProduto('guia-nova')]: null });
    expect(itensAlterados(base, r)).toEqual([{ caminho: caminhoDoProduto('guia-nova'), tipo: 'produto', acao: 'gravar', rotulo: 'Guia Nova', novo: true }]);
    expect(conteudoDeTrabalho(base, r).produtos.map((p) => p.id)).toContain('guia-nova');
    expect(estaVazio(excluirProduto(r, base, 'guia-nova'))).toBe(true);
  });

  it('excluir um produto publicado vira "apagar", some do conteúdo de trabalho e leva suas fotos exclusivas', () => {
    const { base, vazio } = cenario();
    const r = excluirProduto(vazio, base, 'bainha-teste');
    expect(r.produtos).toEqual({ 'bainha-teste': null });
    expect(conteudoDeTrabalho(base, r).produtos.map((p) => p.id)).not.toContain('bainha-teste');
    expect(itensAlterados(base, r)).toEqual([
      { caminho: caminhoDoProduto('bainha-teste'), tipo: 'produto', acao: 'apagar', rotulo: 'Bainha Teste', novo: false },
      { caminho: caminhoDaFoto('bainha-teste-22222222.jpg'), tipo: 'foto', acao: 'apagar', rotulo: 'bainha-teste-22222222.jpg', novo: false },
    ]);
  });

  it('as alterações dos arquivos globais entram e saem do rascunho como as dos produtos', () => {
    const { base, vazio } = cenario();
    const r = definirGlobal(vazio, base, 'cores', [...base.conteudo.cores, { id: 'verde', nome: 'Verde', hex: '#15803D' }]);
    expect(itensAlterados(base, r)).toEqual([{ caminho: caminhoGlobal('cores'), tipo: 'global', acao: 'gravar', rotulo: 'Cores', novo: false }]);
    expect(r.shaOriginal).toEqual({ [caminhoGlobal('cores')]: base.arquivos[caminhoGlobal('cores')] });
    expect(estaVazio(definirGlobal(r, base, 'cores', base.conteudo.cores))).toBe(true);
    const config = definirGlobal(vazio, base, 'config', { ...base.conteudo.config, loja: { ...base.conteudo.config.loja, telefone: '(49) 0000-0000' } });
    expect(itensAlterados(base, config)[0].rotulo).toBe('Configurações');
  });

  describe('fotos', () => {
    it('uma foto nova conta como alteração enquanto algum produto a cita', () => {
      const { base, vazio, coleira } = cenario();
      const nova = foto('coleira-teste-99999999.jpg');
      const r = definirProduto(guardarFoto(vazio, nova.arquivo, bytes()), base, { ...coleira, fotos: [...coleira.fotos, nova] });
      expect(Object.keys(r.fotos)).toEqual(['coleira-teste-99999999.jpg']);
      expect(itensAlterados(base, r).map((i) => [i.tipo, i.acao, i.rotulo])).toEqual([
        ['produto', 'gravar', 'Coleira Teste'],
        ['foto', 'gravar', 'coleira-teste-99999999.jpg'],
      ]);
      expect(contarAlteracoes(base, r)).toBe(2);
    });

    it('tirar a foto do produto joga fora os bytes dela, e o rascunho volta a ficar vazio', () => {
      const { base, vazio, coleira } = cenario();
      const nova = foto('coleira-teste-99999999.jpg');
      const comFoto = definirProduto(guardarFoto(vazio, nova.arquivo, bytes()), base, { ...coleira, fotos: [...coleira.fotos, nova] });
      const sem = definirProduto(comFoto, base, coleira);
      expect(sem.fotos).toEqual({});
      expect(estaVazio(sem)).toBe(true);
    });

    it('trocar a foto de um produto manda a antiga para apagar (órfã) e a nova para gravar', () => {
      const { base, vazio, coleira } = cenario();
      const nova = foto('coleira-teste-99999999.jpg');
      const r = definirProduto(guardarFoto(vazio, nova.arquivo, bytes()), base, { ...coleira, fotos: [nova] });
      expect(fotosOrfas(base, r)).toEqual(['coleira-teste-0a1b2c3d.jpg']);
      expect(itensAlterados(base, r).map((i) => `${i.acao} ${i.rotulo}`)).toEqual([
        'gravar Coleira Teste',
        'gravar coleira-teste-99999999.jpg',
        'apagar coleira-teste-0a1b2c3d.jpg',
      ]);
    });

    it('uma foto que outro produto, ou a abertura de uma linha, ainda cita nunca é órfã', () => {
      const conteudo = conteudoExemplo();
      conteudo.produtos[1].fotos = [foto('cinto-teste-11111111.jpg')]; // o "bainha" passa a usar a foto do cinto
      conteudo.linhas[2].fotoAbertura = 'coleira-teste-0a1b2c3d.jpg';
      const base = baseDeConteudo(conteudo);
      const vazio = rascunhoVazio(base, AGORA);
      const semCinto = excluirProduto(vazio, base, 'cinto-teste');
      expect(fotosOrfas(base, semCinto)).toEqual([]);
      const semColeira = excluirProduto(vazio, base, 'coleira-teste');
      expect(fotosOrfas(base, semColeira)).toEqual([]);
    });

    it('só apaga o que existe no repositório: foto que já não está no mapa de SHAs fica de fora', () => {
      const { base, vazio } = cenario();
      const semArquivo = { ...base, arquivos: Object.fromEntries(Object.entries(base.arquivos).filter(([c]) => !c.endsWith('bainha-teste-22222222.jpg'))) };
      expect(fotosOrfas(semArquivo, excluirProduto(vazio, semArquivo, 'bainha-teste'))).toEqual([]);
    });

    it('fotosEmUso junta as fotos dos produtos e as de abertura das linhas', () => {
      const conteudo = conteudoExemplo();
      conteudo.linhas[0].fotoAbertura = 'abertura-1.jpg';
      expect([...fotosEmUso(conteudo)].sort()).toEqual(['abertura-1.jpg', 'bainha-teste-22222222.jpg', 'cinto-teste-11111111.jpg', 'coleira-teste-0a1b2c3d.jpg']);
    });
  });

  describe('catálogo publicado que mudou', () => {
    it('o que não foi mexido vem do catálogo novo; o que foi mexido, do rascunho', () => {
      const { base, vazio, coleira } = cenario();
      const r = definirProduto(vazio, base, { ...coleira, nome: 'Minha Coleira' });
      const outro: Conteudo = JSON.parse(JSON.stringify(base.conteudo));
      outro.produtos.find((p) => p.id === 'cinto-teste')!.nome = 'Cinto Mudado Por Outra Pessoa';
      outro.produtos.find((p) => p.id === 'coleira-teste')!.nome = 'Coleira Mudada Por Outra Pessoa';
      const novaBase = { ...base, sha: 'b'.repeat(40), conteudo: outro };
      const trabalho = conteudoDeTrabalho(novaBase, r);
      expect(trabalho.produtos.find((p) => p.id === 'cinto-teste')?.nome).toBe('Cinto Mudado Por Outra Pessoa');
      expect(trabalho.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Minha Coleira');
    });
  });

  it('descartar um item tira só aquele arquivo', () => {
    const { base, vazio, coleira } = cenario();
    const r = definirGlobal(definirProduto(vazio, base, { ...coleira, nome: 'X' }), base, 'cores', []);
    const sem = descartarItem(r, base, caminhoDoProduto('coleira-teste'));
    expect(Object.keys(sem.produtos)).toEqual([]);
    expect(Object.keys(sem.globais)).toEqual(['cores']);
    expect(Object.keys(descartarItem(sem, base, caminhoGlobal('cores')).globais)).toEqual([]);
  });

  it('a ordem dos itens: produtos, arquivos globais, fotos novas, fotos apagadas', () => {
    const { base, vazio, coleira } = cenario();
    const nova = foto('coleira-teste-99999999.jpg');
    let r = excluirProduto(vazio, base, 'bainha-teste');
    r = definirGlobal(r, base, 'cores', []);
    r = definirProduto(guardarFoto(r, nova.arquivo, bytes()), base, { ...coleira, fotos: [nova] });
    expect(itensAlterados(base, r).map((i) => i.tipo)).toEqual(['produto', 'produto', 'global', 'foto', 'foto', 'foto']);
    expect(itensAlterados(base, r).map((i) => `${i.acao}:${i.rotulo}`)).toEqual([
      'apagar:Bainha Teste',
      'gravar:Coleira Teste',
      'gravar:Cores',
      'gravar:coleira-teste-99999999.jpg',
      'apagar:bainha-teste-22222222.jpg',
      'apagar:coleira-teste-0a1b2c3d.jpg',
    ]);
  });
});

describe('produtoAtual', () => {
  it('o do rascunho quando foi mexido, o publicado quando não, e nada se foi excluído ou não existe', () => {
    const base = baseDeConteudo();
    const vazio = rascunhoVazio(base);
    const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    expect(produtoAtual(base, vazio, 'coleira-teste')).toBe(coleira);
    expect(produtoAtual(base, definirProduto(vazio, base, { ...coleira, nome: 'Outro' }), 'coleira-teste')?.nome).toBe('Outro');
    expect(produtoAtual(base, excluirProduto(vazio, base, 'coleira-teste'), 'coleira-teste')).toBeUndefined();
    expect(produtoAtual(base, vazio, 'x')).toBeUndefined();
  });
});

describe('igualJson', () => {
  it('compara dados JSON sem se importar com a ordem das chaves', () => {
    expect(igualJson({ a: 1, b: [1, { c: null }] }, { b: [1, { c: null }], a: 1 })).toBe(true);
    expect(igualJson({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(igualJson([1, 2], [2, 1])).toBe(false);
    expect(igualJson(null, null)).toBe(true);
    expect(igualJson(null, {})).toBe(false);
    expect(igualJson([], {})).toBe(false);
    expect(igualJson('a', 'a')).toBe(true);
    expect(igualJson(1, '1')).toBe(false);
  });
});
