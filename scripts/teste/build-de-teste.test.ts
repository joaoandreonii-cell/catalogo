import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { obterConteudo } from '../../src/lib/conteudo/carregar';
import { gerarCatalogo, type CatalogoIndice } from '../../src/lib/conteudo/indice';
import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
import { PASTA_DA_COPIA_FIXA, problemaDoBuildDeTeste } from './build-de-teste';

const copiaFixa = path.resolve(PASTA_DA_COPIA_FIXA);

/** Um `out/` de mentira, só com o `catalogo.json` que o build da cópia fixa gravaria (com o que o teste mudar). */
function outCom(mudar: (catalogo: CatalogoIndice) => void = () => {}): string {
  const out = criarDiretorioTemporario('out-');
  const catalogo = gerarCatalogo(obterConteudo(copiaFixa), '2026-10-04T12:00:00.000Z');
  mudar(catalogo);
  fs.writeFileSync(path.join(out, 'catalogo.json'), JSON.stringify(catalogo));
  return out;
}

describe('problemaDoBuildDeTeste', () => {
  it('um out/ feito da cópia fixa passa (a data do build e os PDFs não contam)', () => {
    const out = outCom((c) => {
      c.geradoEm = '2030-01-01T00:00:00.000Z';
      c.pdfs = [{ arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 1, atualizadoEm: '2030-01-01T00:00:00.000Z' }];
    });
    expect(problemaDoBuildDeTeste(out, copiaFixa)).toBeNull();
  });

  it('um out/ feito de outro conteúdo (o content/ que o painel mudou) é recusado, com o comando que resolve', () => {
    const out = outCom((c) => {
      c.produtos[0].nome = 'Produto que o painel renomeou';
    });
    expect(problemaDoBuildDeTeste(out, copiaFixa)).toBe(
      'O out/ não saiu da cópia fixa do conteúdo inicial, e os testes ponta a ponta dependem dela. Rode "npm run build:teste" e depois os testes.',
    );
  });

  it('sem build nenhum, pede o build de teste', () => {
    expect(problemaDoBuildDeTeste(criarDiretorioTemporario('vazio-'), copiaFixa)).toBe(
      'Não há catalogo.json no out/. Rode "npm run build:teste" antes dos testes ponta a ponta.',
    );
  });
});
