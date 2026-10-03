import { describe, expect, it } from 'vitest';
import { produtoExemplo } from '../conteudo/exemplo';
import { reconciliar } from './reconciliar';
import {
  caminhoDaFoto,
  caminhoDoProduto,
  caminhoGlobal,
  conteudoDeTrabalho,
  definirGlobal,
  definirProduto,
  descartarItem,
  estaVazio,
  excluirProduto,
  guardarFoto,
  itensAlterados,
  manterMinha,
  rascunhoVazio,
} from './rascunho';
import { baseDeConteudo, evoluirBase } from './teste-painel';

const base = baseDeConteudo();
const vazio = rascunhoVazio(base, new Date('2026-10-03T12:00:00Z'));
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const CAMINHO_COLEIRA = caminhoDoProduto('coleira-teste');
const nomeDe = (c: ReturnType<typeof conteudoDeTrabalho>, id: string) => c.produtos.find((p) => p.id === id)?.nome;

describe('reconciliar', () => {
  it('com o mesmo catálogo publicado, nada muda', () => {
    const r = definirProduto(vazio, base, { ...coleira, nome: 'Minha' });
    const resultado = reconciliar(r, base);
    expect(resultado).toEqual({ rascunho: r, conflitos: [], jaPublicados: [], desatualizado: false });
  });

  it('um rascunho vazio nunca está "desatualizado"', () => {
    const nova = evoluirBase(base, { mudar: () => {}, alterados: ['content/config.json'] });
    expect(reconciliar(vazio, nova).desatualizado).toBe(false);
  });

  it('outra pessoa mexeu em OUTRO arquivo: o rascunho segue, o outro arquivo vem atualizado e o aviso aparece', () => {
    const r = definirProduto(vazio, base, { ...coleira, nome: 'Minha Coleira' });
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.produtos.find((p) => p.id === 'cinto-teste')!.nome = 'Cinto da Outra Pessoa';
      },
      alterados: [caminhoDoProduto('cinto-teste')],
    });
    const resultado = reconciliar(r, nova);
    expect(resultado.conflitos).toEqual([]);
    expect(resultado.desatualizado).toBe(true);
    expect(resultado.rascunho.baseSha).toBe(nova.sha);
    const trabalho = conteudoDeTrabalho(nova, resultado.rascunho);
    expect([nomeDe(trabalho, 'cinto-teste'), nomeDe(trabalho, 'coleira-teste')]).toEqual(['Cinto da Outra Pessoa', 'Minha Coleira']);
  });

  describe('o mesmo arquivo mudou nos dois lados', () => {
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.produtos.find((p) => p.id === 'coleira-teste')!.nome = 'Coleira da Outra Pessoa';
      },
      alterados: [CAMINHO_COLEIRA],
    });
    const meu = definirProduto(vazio, base, { ...coleira, nome: 'Minha Coleira' });

    it('vira conflito, com o nome do produto e o que cada lado queria', () => {
      const { conflitos, rascunho } = reconciliar(meu, nova);
      expect(conflitos).toEqual([{ caminho: CAMINHO_COLEIRA, tipo: 'produto', rotulo: 'Minha Coleira', motivo: 'alterado', minha: 'gravar' }]);
      expect(rascunho.produtos['coleira-teste']?.nome).toBe('Minha Coleira');
    });

    it('"manter a minha versão" resolve: o próximo confere sem conflito, com o SHA novo', () => {
      const { rascunho } = reconciliar(meu, nova);
      const mantida = manterMinha(rascunho, nova, CAMINHO_COLEIRA);
      expect(reconciliar(mantida, nova).conflitos).toEqual([]);
      expect(mantida.shaOriginal[CAMINHO_COLEIRA]).toBe(nova.arquivos[CAMINHO_COLEIRA]);
    });

    it('"descartar minhas alterações neste item" resolve: o produto volta a ser o publicado', () => {
      const { rascunho } = reconciliar(meu, nova);
      const descartada = descartarItem(rascunho, nova, CAMINHO_COLEIRA);
      expect(estaVazio(descartada)).toBe(true);
      expect(nomeDe(conteudoDeTrabalho(nova, descartada), 'coleira-teste')).toBe('Coleira da Outra Pessoa');
    });
  });

  it('o que o rascunho queria já está publicado igual (um envio que deu 5xx): sai do rascunho, e a foto nova some junto', () => {
    const arquivo = 'guia-nova-1a2b3c4d.jpg';
    const guia = produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos: [{ arquivo, alt: 'Guia', pontos: [] }] });
    const r = definirProduto(guardarFoto(vazio, arquivo, new Blob(['x'])), base, guia);
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.produtos.push(JSON.parse(JSON.stringify(guia)));
      },
      alterados: [caminhoDoProduto('guia-nova'), caminhoDaFoto(arquivo)],
    });
    const resultado = reconciliar(r, nova);
    expect(resultado.jaPublicados).toEqual(['Guia Nova']);
    expect(resultado.conflitos).toEqual([]);
    expect(estaVazio(resultado.rascunho)).toBe(true);
  });

  it('a mesma alteração publicada em arquivo global também sai do rascunho', () => {
    const cores = [...base.conteudo.cores, { id: 'verde', nome: 'Verde', hex: '#15803D' }];
    const r = definirGlobal(vazio, base, 'cores', cores);
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.cores = JSON.parse(JSON.stringify(cores));
      },
      alterados: [caminhoGlobal('cores')],
    });
    const resultado = reconciliar(r, nova);
    expect(resultado.jaPublicados).toEqual(['Cores']);
    expect(estaVazio(resultado.rascunho)).toBe(true);
  });

  it('arquivo global diferente nos dois lados é conflito, chamado pelo nome da tela', () => {
    const r = definirGlobal(vazio, base, 'cores', []);
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.cores = c.cores.slice(0, 1);
      },
      alterados: [caminhoGlobal('cores')],
    });
    expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: 'content/cores.json', tipo: 'global', rotulo: 'Cores', motivo: 'alterado', minha: 'gravar' }]);
  });

  describe('exclusões', () => {
    const CAMINHO_BAINHA = caminhoDoProduto('bainha-teste');

    it('eu excluí e outra pessoa também: já está feito', () => {
      const r = excluirProduto(vazio, base, 'bainha-teste');
      const nova = evoluirBase(base, {
        mudar: (c) => {
          c.produtos = c.produtos.filter((p) => p.id !== 'bainha-teste');
        },
        removidos: [CAMINHO_BAINHA, caminhoDaFoto('bainha-teste-22222222.jpg')],
      });
      const resultado = reconciliar(r, nova);
      // Sem o produto no catálogo novo, o nome já não está à mão: o rótulo é o id.
      expect(resultado.jaPublicados).toEqual(['bainha-teste']);
      expect(estaVazio(resultado.rascunho)).toBe(true);
    });

    it('eu excluí e outra pessoa mexeu no produto: conflito (minha ação: apagar)', () => {
      const r = excluirProduto(vazio, base, 'bainha-teste');
      const nova = evoluirBase(base, {
        mudar: (c) => {
          c.produtos.find((p) => p.id === 'bainha-teste')!.resumo = 'Mudou.';
        },
        alterados: [CAMINHO_BAINHA],
      });
      expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: CAMINHO_BAINHA, tipo: 'produto', rotulo: 'Bainha Teste', motivo: 'alterado', minha: 'apagar' }]);
    });

    it('eu mexi e outra pessoa excluiu: conflito "apagado por outro"', () => {
      const r = definirProduto(vazio, base, { ...base.conteudo.produtos.find((p) => p.id === 'bainha-teste')!, resumo: 'Meu resumo.' });
      const nova = evoluirBase(base, {
        mudar: (c) => {
          c.produtos = c.produtos.filter((p) => p.id !== 'bainha-teste');
        },
        removidos: [CAMINHO_BAINHA],
      });
      expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: CAMINHO_BAINHA, tipo: 'produto', rotulo: 'Bainha Teste', motivo: 'apagado-por-outro', minha: 'gravar' }]);
    });
  });

  it('eu criei um produto e outra pessoa criou outro com o mesmo id: conflito "criado por outro"', () => {
    const meu = produtoExemplo({ id: 'guia-nova', nome: 'Guia Minha', fotos: [{ arquivo: 'guia-nova-1a2b3c4d.jpg', alt: 'x', pontos: [] }] });
    const r = definirProduto(guardarFoto(vazio, 'guia-nova-1a2b3c4d.jpg', new Blob(['x'])), base, meu);
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.produtos.push({ ...meu, nome: 'Guia da Outra Pessoa' });
      },
      alterados: [caminhoDoProduto('guia-nova')],
    });
    expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: caminhoDoProduto('guia-nova'), tipo: 'produto', rotulo: 'Guia Minha', motivo: 'criado-por-outro', minha: 'gravar' }]);
  });

  it('uma foto nova cujo nome já está no repositório não vai de novo na publicação', () => {
    const arquivo = 'coleira-teste-99999999.jpg';
    const r = definirProduto(guardarFoto(vazio, arquivo, new Blob(['x'])), base, { ...coleira, fotos: [...coleira.fotos, { arquivo, alt: 'Nova', pontos: [] }] });
    expect(itensAlterados(base, r).map((i) => i.rotulo)).toContain(arquivo);
    const comArquivo = { ...base, arquivos: { ...base.arquivos, [caminhoDaFoto(arquivo)]: 'c'.repeat(40) } };
    expect(itensAlterados(comArquivo, r).map((i) => i.rotulo)).not.toContain(arquivo);
  });
});
