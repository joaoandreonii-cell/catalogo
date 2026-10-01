import { describe, expect, it } from 'vitest';
import type { Grade } from '../conteudo/esquemas';
import { conteudoExemplo, gradeTamanhoCor } from '../conteudo/exemplo';
import { medidasDaGrade } from './medidas';

const { cores } = conteudoExemplo();

describe('medidasDaGrade', () => {
  it('monta a tabela Valor · Ref. · Medida a partir do eixo principal', () => {
    expect(medidasDaGrade(gradeTamanhoCor(), cores)).toEqual({
      nomeEixo: 'Tamanho',
      temRef: true,
      temMedida: true,
      linhas: [
        { id: 'n-02', rotulo: 'Nº 02', ref: '1593', medida: '1,5 × 33 cm' },
        { id: 'n-03', rotulo: 'Nº 03', ref: '1594', medida: '1,5 × 36 cm' },
        { id: 'n-04', rotulo: 'Nº 04', ref: '1595', medida: '2 × 40 cm' },
      ],
    });
  });

  it('indica a falta de referência ou de medida, para a tabela esconder a coluna', () => {
    const grade: Grade = {
      principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'n-08', rotulo: 'Nº 08', medida: '51 cm' }, { id: 'n-09', rotulo: 'Nº 09' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(medidasDaGrade(grade, cores)).toMatchObject({
      temRef: false,
      temMedida: true,
      linhas: [{ ref: null, medida: '51 cm' }, { ref: null, medida: null }],
    });
  });

  it('não há tabela sem eixo principal, nem quando nenhum valor tem medida ou referência', () => {
    expect(medidasDaGrade({ principal: null, secundario: null, indisponiveis: [] }, cores)).toBeNull();
    const bainha: Grade = {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '12', rotulo: '12"' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(medidasDaGrade(bainha, cores)).toBeNull();
  });

  it('usa o nome da paleta quando o eixo principal é de cor', () => {
    const grade: Grade = { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto', ref: '2001' }] }, secundario: null, indisponiveis: [] };
    expect(medidasDaGrade(grade, cores)?.linhas[0]).toEqual({ id: 'preto', rotulo: 'Preto', ref: '2001', medida: null });
  });
});
