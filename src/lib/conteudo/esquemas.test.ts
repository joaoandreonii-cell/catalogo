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
});
