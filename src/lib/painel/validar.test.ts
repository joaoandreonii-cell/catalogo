import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Produto } from '../conteudo/esquemas';
import { comPreco } from '../precos/operacoes';
import { editarPrecos } from './globais';
import { definirGlobal, definirProduto, excluirProduto, guardarFoto, precosMudam, rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';
import { temErro, validarTrabalho } from './validar';

const base = baseDeConteudo();
const vazio = rascunhoVazio(base, new Date('2026-10-03T12:00:00Z'));
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const editar = (sobrescrever: Partial<Produto>) => definirProduto(vazio, base, { ...coleira, ...sobrescrever });
const erros = (r: ReturnType<typeof editar>) => validarTrabalho(base, r).filter((p) => p.nivel === 'erro');
const avisos = (r: ReturnType<typeof editar>) => validarTrabalho(base, r).filter((p) => p.nivel === 'aviso');

describe('validarTrabalho', () => {
  it('um rascunho vazio, ou uma alteração boa, não tem problema', () => {
    expect(validarTrabalho(base, vazio)).toEqual([]);
    expect(validarTrabalho(base, editar({ nome: 'Coleira Nova' }))).toEqual([]);
    expect(temErro([])).toBe(false);
  });

  it('um produto do rascunho guardado antes da 7c, ainda com "pdfPaginaInteira", não tem problema', () => {
    // O IndexedDB devolve o rascunho como foi gravado, sem passar pelo zod: o campo que saiu do esquema pode vir junto.
    const antigo = { ...coleira, nome: 'Coleira Antiga', pdfPaginaInteira: true } as Produto;
    expect(validarTrabalho(base, definirProduto(vazio, base, antigo))).toEqual([]);
  });

  it('campo obrigatório vazio: o nome do produto, a mensagem com o campo e o link para ele', () => {
    expect(erros(editar({ nome: '' }))).toEqual([
      { nivel: 'erro', onde: 'coleira-teste', mensagem: 'Nome: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-nome' },
    ]);
    expect(erros(editar({ descricao: '   ' }))[0]).toMatchObject({ onde: 'Coleira Teste', mensagem: 'Descrição: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-descricao' });
  });

  it('o resumo passa de 180 caracteres', () => {
    expect(erros(editar({ resumo: 'a'.repeat(181) }))[0]).toMatchObject({ mensagem: 'Resumo: O resumo pode ter no máximo 180 caracteres', href: '/admin/produto?id=coleira-teste#campo-resumo' });
  });

  it('um item da ficha vazio diz qual é', () => {
    const r = editar({ ficha: [{ rotulo: 'Material', valor: 'Couro' }, { rotulo: 'Cor', valor: '' }] });
    expect(erros(r)).toEqual([{ nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Ficha técnica, item 2, valor: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-ficha' }]);
  });

  it('produto sem foto, e foto sem texto alternativo', () => {
    expect(erros(editar({ fotos: [] }))[0]).toMatchObject({ mensagem: 'Fotos: Cadastre pelo menos uma foto', href: '/admin/produto?id=coleira-teste#campo-fotos' });
    expect(erros(editar({ fotos: [{ ...coleira.fotos[0], alt: '' }] }))[0]).toMatchObject({ mensagem: 'Fotos, foto 1, texto alternativo: Campo obrigatório' });
  });

  it('valor da grade sem rótulo e cor fora da paleta', () => {
    const grade = {
      principal: { nome: 'Tamanho', tipo: 'texto' as const, valores: [{ id: 'n-01', rotulo: 'Nº 01' }, { id: 'n-02' }] },
      secundario: { nome: 'Cor', tipo: 'cor' as const, valores: [{ id: 'preto' }, { id: 'lilas' }] },
      indisponiveis: [],
    };
    const mensagens = erros(editar({ grade })).map((p) => p.mensagem);
    expect(mensagens).toContain('Valor n-02 do eixo Tamanho sem rótulo');
    expect(mensagens).toContain('Cor inexistente na paleta: lilas');
    expect(erros(editar({ grade })).every((p) => p.href === '/admin/produto?id=coleira-teste#campo-grade')).toBe(true);
  });

  it('pontos de anatomia: x e y fora de 0 a 100, e mais de 6 pontos numa foto', () => {
    const comPontos = (pontos: Produto['fotos'][number]['pontos']) => editar({ fotos: [{ ...coleira.fotos[0], pontos }] });
    const href = '/admin/produto?id=coleira-teste#campo-fotos';
    expect(erros(comPontos([{ x: 101, y: 50, texto: 'Fivela' }]))).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Fotos, foto 1, ponto 1, x: Demasiado grande: esperava que o número fosse <= 100', href },
    ]);
    expect(erros(comPontos([{ x: 50, y: -1, texto: 'Fivela' }]))).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Fotos, foto 1, ponto 1, y: Demasiado pequeno: esperava que o número fosse >= 0', href },
    ]);
    const sete = Array.from({ length: 7 }, (_, i) => ({ x: i * 10, y: 50, texto: `Ponto ${i + 1}` }));
    expect(erros(comPontos(sete))).toEqual([{ nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Fotos, foto 1, pontos: No máximo 6 pontos por foto', href }]);
    expect(erros(comPontos(sete.slice(0, 6)))).toEqual([]);
  });

  it('foto ligada a uma variante que não existe, ou com um id que não é slug, leva à seção de fotos', () => {
    const href = '/admin/produto?id=coleira-teste#campo-fotos';
    expect(erros(editar({ fotos: [{ ...coleira.fotos[0], variante: 'n-09' }] }))).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Foto 1 ligada a uma variante que não existe: n-09', href },
    ]);
    expect(erros(editar({ fotos: [{ ...coleira.fotos[0], variante: 'Nº 09' }] }))[0]).toMatchObject({
      mensagem: 'Fotos, foto 1, variante: Use só letras minúsculas sem acento, números e hífens',
      href,
    });
    expect(erros(editar({ fotos: [{ ...coleira.fotos[0], variante: 'n-03' }] }))).toEqual([]);
  });

  it('foto citada que não existe é erro, a menos que os bytes estejam no rascunho', () => {
    const nova = { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] };
    const semBytes = editar({ fotos: [...coleira.fotos, nova] });
    expect(erros(semBytes)).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Foto não encontrada: coleira-teste-99999999.jpg', href: '/admin/produto?id=coleira-teste#campo-fotos' },
    ]);
    const comBytes = definirProduto(guardarFoto(vazio, nova.arquivo, new Blob(['x'])), base, { ...coleira, fotos: [...coleira.fotos, nova] });
    expect(erros(comBytes)).toEqual([]);
  });

  it('categoria de outra linha aponta para o campo da categoria', () => {
    const r = editar({ linha: 'profissional' });
    expect(erros(r)).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'A categoria Coleiras não pertence à linha profissional', href: '/admin/produto?id=coleira-teste#campo-categoria' },
    ]);
  });

  it('arquivos globais: cada um leva para a sua tela', () => {
    const cores = definirGlobal(vazio, base, 'cores', [{ id: 'preto', nome: 'Preto', hex: 'preto' }, { id: 'azul', nome: 'Azul', hex: '#1447C4' }]);
    expect(erros(cores)).toEqual([{ nivel: 'erro', onde: 'Cores', mensagem: 'Cores, item 1, hex: Use o formato #RRGGBB', href: '/admin/cores' }]);
    const config = definirGlobal(vazio, base, 'config', { ...base.conteudo.config, loja: { ...base.conteudo.config.loja, whatsapp: '123' } });
    expect(erros(config)[0]).toMatchObject({ onde: 'Configurações', href: '/admin/configuracoes' });
    const linhas = definirGlobal(vazio, base, 'linhas', base.conteudo.linhas.map((l) => (l.id === 'pet' ? { ...l, nome: '' } : l)));
    expect(erros(linhas)[0]).toMatchObject({ onde: 'Linhas', href: '/admin/linhas' });
    const categorias = definirGlobal(vazio, base, 'categorias', base.conteudo.categorias.filter((c) => c.id !== 'coleiras'));
    expect(erros(categorias)).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Categoria inexistente: coleiras', href: '/admin/produto?id=coleira-teste#campo-categoria' },
    ]);
  });

  it('excluir o produto em destaque da página inicial é erro, com link para as configurações', () => {
    expect(erros(excluirProduto(vazio, base, 'cinto-teste'))).toEqual([
      { nivel: 'erro', onde: 'Configurações', mensagem: 'Produto em destaque inexistente ou inativo: cinto-teste', href: '/admin/configuracoes' },
    ]);
  });

  it('um JSON grande demais para a API é erro', () => {
    const r = editar({ descricao: 'x'.repeat(260 * 1024) });
    expect(erros(r)).toEqual([{ nivel: 'erro', onde: 'Coleira Teste', mensagem: 'O arquivo tem 262 KB; o máximo é 256 KB.', href: '/admin' }]);
  });

  it('mais de 300 arquivos de uma vez é erro, e 300 ainda passa', () => {
    const novos = (quantos: number) => {
      let r = vazio;
      for (let i = 0; i < quantos; i += 1) r = definirProduto(r, base, produtoExemplo({ id: `produto-${i}`, nome: `Produto ${i}`, ref: null }));
      return r;
    };
    const demais = erros(novos(301)).filter((p) => p.onde === 'Publicação');
    expect(demais).toEqual([{ nivel: 'erro', onde: 'Publicação', mensagem: 'São 301 arquivos de uma vez; o máximo é 300. Publique em partes.', href: '/admin' }]);
    expect(erros(novos(300))).toEqual([]);
  });

  it('textos que somam mais de 1 MB são erro, mesmo com cada arquivo abaixo de 256 KB', () => {
    let r = vazio;
    for (let i = 0; i < 5; i += 1) r = definirProduto(r, base, produtoExemplo({ id: `produto-grande-${i}`, nome: `Grande ${i}`, ref: null, descricao: 'x'.repeat(230_000) }));
    expect(erros(r)).toEqual([{ nivel: 'erro', onde: 'Publicação', mensagem: 'Os textos somam 1127 KB; o máximo é 1024 KB. Publique em partes.', href: '/admin' }]);
  });

  describe('avisos (não bloqueiam)', () => {
    it('"a revisar" só aparece para o produto que o rascunho mexeu', () => {
      const conteudo = conteudoExemplo();
      conteudo.produtos[0].revisar = ['cores'];
      conteudo.produtos[1].revisar = ['medidas'];
      const b = baseDeConteudo(conteudo);
      const cinto = b.conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
      const r = definirProduto(rascunhoVazio(b), b, { ...cinto, nome: 'Cinto Mudado' });
      expect(validarTrabalho(b, r)).toEqual([{ nivel: 'aviso', onde: 'Cinto Mudado', mensagem: 'A revisar: cores', href: '/admin/produto?id=cinto-teste' }]);
      expect(temErro(validarTrabalho(b, r))).toBe(false);
    });

    it('referência repetida entre produtos', () => {
      const r = definirProduto(vazio, base, { ...coleira, ref: '1727' });
      expect(avisos(r).map((p) => p.mensagem)).toEqual(['Referência 1727 usada mais de uma vez: cinto-teste, coleira-teste']);
    });

    it('o que pode fazer o produto ocupar 2 páginas no PDF, com link para o campo', () => {
      const r = editar({ nome: 'a'.repeat(100) });
      expect(avisos(r)).toEqual([
        {
          nivel: 'aviso',
          onde: 'a'.repeat(100),
          mensagem: 'O nome tem 100 caracteres. Acima de 90, ele vai para a 3ª linha no PDF e o produto pode ocupar 2 páginas.',
          href: '/admin/produto?id=coleira-teste#campo-nome',
        },
      ]);
      expect(temErro(validarTrabalho(base, r))).toBe(false);
    });

    it('avisos do PDF só dos produtos que o rascunho mexeu', () => {
      const conteudo = conteudoExemplo();
      conteudo.produtos[0].nome = 'a'.repeat(100);
      const b = baseDeConteudo(conteudo);
      expect(validarTrabalho(b, rascunhoVazio(b))).toEqual([]);
    });
  });

  describe('preços com o Atacado maior que o Lojista', () => {
    const publicados = { precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 840, atacado: 900 } } } };
    const baseComPrecos = baseDeConteudo(conteudoExemplo(), 'a'.repeat(40), publicados);
    const mudarPrecos = (precos: typeof publicados) => definirGlobal(rascunhoVazio(baseComPrecos), baseComPrecos, 'precos', precos);

    it('é um aviso (não impede de publicar), com o link da tela Preços, quando o rascunho mexe nos preços', () => {
      const r = mudarPrecos({ precos: { 'coleira-teste': { ...publicados.precos['coleira-teste'], 'n-02': { lojista: 780, atacado: 800 } } } });
      const problemas = validarTrabalho(baseComPrecos, r);
      expect(problemas).toEqual([
        {
          nivel: 'aviso',
          onde: 'Preços',
          mensagem: '2 itens estão com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02; Coleira Teste, Nº 03.',
          href: '/admin/precos',
        },
      ]);
      expect(temErro(problemas)).toBe(false);
    });

    it('só aparece quando o rascunho mexe nos preços: o que já está publicado não é repetido a cada publicação', () => {
      expect(validarTrabalho(baseComPrecos, rascunhoVazio(baseComPrecos))).toEqual([]);
      expect(validarTrabalho(baseComPrecos, definirProduto(rascunhoVazio(baseComPrecos), baseComPrecos, { ...coleira, nome: 'Coleira Nova' }))).toEqual([]);
    });

    it('quando o rascunho corrige os preços, o aviso some', () => {
      const r = mudarPrecos({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 840, atacado: 800 } } } });
      expect(validarTrabalho(baseComPrecos, r)).toEqual([]);
    });

    it('um preço digitado num produto novo e que depois foi excluído não faz o aviso aparecer: os preços não entram na publicação', () => {
      // O preço órfão fica no rascunho (para desfazer a exclusão), mas `precos.json` não muda e não vai no commit.
      const novo = produtoExemplo({ id: 'produto-novo', nome: 'Produto Novo' });
      let r = definirProduto(rascunhoVazio(baseComPrecos), baseComPrecos, { ...coleira, nome: 'Coleira Nova' });
      r = definirProduto(r, baseComPrecos, novo);
      r = editarPrecos((p) => comPreco(p, 'produto-novo', '_', 'lojista', 100))(r, baseComPrecos);
      r = excluirProduto(r, baseComPrecos, 'produto-novo');
      expect(r.globais.precos).toBeDefined();
      expect(precosMudam(baseComPrecos, r)).toBe(false);
      expect(validarTrabalho(baseComPrecos, r)).toEqual([]);
    });
  });

  it('não repete a mesma mensagem', () => {
    const r = definirProduto(vazio, base, produtoExemplo({ id: 'guia-nova', nome: '', fotos: [] }));
    const mensagens = validarTrabalho(base, r).map((p) => `${p.onde}|${p.mensagem}`);
    expect(new Set(mensagens).size).toBe(mensagens.length);
  });
});
