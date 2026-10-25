import { describe, expect, it } from 'vitest';
import { esquemaConfig, esquemaFoto, esquemaProduto } from './esquemas';
import { conteudoExemplo, produtoExemplo } from './exemplo';

describe('esquemaProduto', () => {
  it('aceita os produtos do conteúdo de exemplo', () => {
    for (const produto of conteudoExemplo().produtos) {
      expect(esquemaProduto.safeParse(produto).success, produto.id).toBe(true);
    }
  });

  it('recusa id que não é slug', () => {
    const r = esquemaProduto.safeParse(produtoExemplo({ id: 'Coleira Teste' }));
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(['id']);
  });

  it('recusa resumo com mais de 180 caracteres', () => {
    const r = esquemaProduto.safeParse(produtoExemplo({ resumo: 'a'.repeat(181) }));
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe('O resumo pode ter no máximo 180 caracteres');
  });

  it('exige pelo menos uma foto', () => {
    const r = esquemaProduto.safeParse(produtoExemplo({ fotos: [] }));
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe('Cadastre pelo menos uma foto');
  });

  it('um arquivo de antes da 7c, com "pdfPaginaInteira", continua valendo e o campo some ao ler', () => {
    for (const pdfPaginaInteira of [false, true]) {
      const r = esquemaProduto.safeParse({ ...produtoExemplo(), pdfPaginaInteira });
      expect(r.success).toBe(true);
      expect(r.data).not.toHaveProperty('pdfPaginaInteira');
    }
  });
});

describe('esquemaFoto', () => {
  it('limita a 6 pontos de anatomia por foto', () => {
    const ponto = { x: 10, y: 10, texto: 'Detalhe' };
    const r = esquemaFoto.safeParse({ arquivo: 'cinto-0a1b2c3d.jpg', alt: 'Cinto', pontos: Array(7).fill(ponto) });
    expect(r.success).toBe(false);
  });

  it('recusa nome de arquivo que não é .jpg em slug', () => {
    expect(esquemaFoto.safeParse({ arquivo: 'Cinto Novo.png', alt: 'Cinto', pontos: [] }).success).toBe(false);
  });

  it('a ligação com uma variante é opcional e guarda o id do valor do eixo principal', () => {
    const foto = { arquivo: 'cinto-0a1b2c3d.jpg', alt: 'Cinto', pontos: [] };
    expect(esquemaFoto.parse(foto)).not.toHaveProperty('variante');
    expect(esquemaFoto.parse({ ...foto, variante: 'couro' }).variante).toBe('couro');
    expect(esquemaFoto.safeParse({ ...foto, variante: 'Couro' }).success).toBe(false);
  });
});

describe('esquemaConfig', () => {
  it('aceita a configuração de exemplo', () => {
    expect(esquemaConfig.safeParse(conteudoExemplo().config).success).toBe(true);
  });

  it('exige WhatsApp só com dígitos, começando por 55', () => {
    const config = conteudoExemplo().config;
    const formatado = { ...config, loja: { ...config.loja, whatsapp: '(49) 3555-2636' } };
    expect(esquemaConfig.safeParse(formatado).success).toBe(false);
  });

  it('Instagram e Facebook aceitam vazio (a loja não tem a rede), mas não um texto que não é endereço', () => {
    const config = conteudoExemplo().config;
    const semRedes = { ...config, loja: { ...config.loja, instagram: '', facebook: '' } };
    expect(esquemaConfig.safeParse(semRedes).success).toBe(true);
    const errado = esquemaConfig.safeParse({ ...config, loja: { ...config.loja, instagram: 'instagram' } });
    expect(errado.error?.issues.map((i) => [i.path.join('.'), i.message])).toEqual([['loja.instagram', 'Formato do URL inválido']]);
  });

  it('a razão social e o CNPJ da loja são opcionais (arquivos antigos não têm), e o CNPJ, quando vem, tem de valer', () => {
    const { razaoSocial: _semRazao, cnpj: _semCnpj, ...lojaAntiga } = conteudoExemplo().config.loja;
    expect(esquemaConfig.parse({ ...conteudoExemplo().config, loja: lojaAntiga }).loja).toMatchObject({ razaoSocial: '', cnpj: '' });
    const com = (cnpj: string) => esquemaConfig.safeParse({ ...conteudoExemplo().config, loja: { ...conteudoExemplo().config.loja, cnpj } });
    expect(com('11.222.333/0001-81').success).toBe(true);
    expect(com('11.222.333/0001-82').error?.issues.map((i) => [i.path.join('.'), i.message])).toEqual([['loja.cnpj', 'CNPJ inválido. Confira os números e as letras.']]);
  });

  it('o slogan é opcional: um arquivo antigo, sem o campo, vale com o slogan vazio', () => {
    const { slogan: _semSlogan, ...lojaAntiga } = conteudoExemplo().config.loja;
    const lido = esquemaConfig.parse({ ...conteudoExemplo().config, loja: lojaAntiga });
    expect(lido.loja.slogan).toBe('');
  });
});
