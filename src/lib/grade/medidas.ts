import type { Cor, Grade } from '../conteudo/esquemas';
import { rotuloValor } from './resumo';

export type LinhaMedida = { id: string; rotulo: string; ref: string | null; medida: string | null };
export type Medidas = { nomeEixo: string; temRef: boolean; temMedida: boolean; linhas: LinhaMedida[] };

/** Tabela de medidas da página de produto (spec §8.4): só existe quando o eixo principal tem medida ou ref. */
export function medidasDaGrade(grade: Grade, cores: readonly Cor[]): Medidas | null {
  const eixo = grade.principal;
  if (!eixo) return null;
  const temRef = eixo.valores.some((v) => Boolean(v.ref));
  const temMedida = eixo.valores.some((v) => Boolean(v.medida));
  if (!temRef && !temMedida) return null;
  return {
    nomeEixo: eixo.nome,
    temRef,
    temMedida,
    linhas: eixo.valores.map((v) => ({ id: v.id, rotulo: rotuloValor(eixo, v, cores), ref: v.ref ?? null, medida: v.medida ?? null })),
  };
}
