import type { Cor, Eixo, Foto, Grade, Produto } from '../conteudo/esquemas';
import { chavesValidas } from './celulas';
import { rotuloValor } from './resumo';
import { gradeComSortidas } from './sortidas';

export type FormaGrade = 'sem-eixos' | 'um-eixo' | 'dois-eixos';
/** `foto`: a foto ligada a esse valor do eixo principal (a primeira, se houver mais de uma), para a miniatura da grade. */
export type ValorVisao = { id: string; rotulo: string; medida: string | null; ref: string | null; hex: string | null; foto: string | null };
export type EixoVisao = { nome: string; tipo: Eixo['tipo']; valores: ValorVisao[] };

/** O que a grade de pedido precisa saber do produto, em dados simples (vai do servidor para o cliente). */
export type VisaoGrade = {
  produtoId: string;
  nome: string;
  forma: FormaGrade;
  principal: EixoVisao | null;
  secundario: EixoVisao | null;
  celulas: string[];
};

export function formaDaGrade(grade: Grade): FormaGrade {
  if (!grade.principal) return 'sem-eixos';
  return grade.secundario ? 'dois-eixos' : 'um-eixo';
}

/** `fotos`: as do produto, só para o eixo principal (o secundário não tem fotos ligadas). */
function eixoVisao(eixo: Eixo | null, cores: readonly Cor[], fotos: readonly Foto[] = []): EixoVisao | null {
  if (!eixo) return null;
  return {
    nome: eixo.nome,
    tipo: eixo.tipo,
    valores: eixo.valores.map((v) => ({
      id: v.id,
      rotulo: rotuloValor(eixo, v, cores),
      medida: v.medida ?? null,
      ref: v.ref ?? null,
      hex: eixo.tipo === 'cor' ? (cores.find((c) => c.id === v.id)?.hex ?? null) : null,
      foto: fotos.find((f) => f.variante === v.id)?.arquivo ?? null,
    })),
  };
}

/** Grade de pedido (spec §8.5): forma, eixos com rótulos (e as Sortidas no eixo de cor) e as células que o lojista pode preencher. */
export function visaoDaGrade(produto: Produto, cores: readonly Cor[]): VisaoGrade {
  const grade = gradeComSortidas(produto.grade);
  return {
    produtoId: produto.id,
    nome: produto.nome,
    forma: formaDaGrade(grade),
    principal: eixoVisao(grade.principal, cores, produto.fotos),
    secundario: eixoVisao(grade.secundario, cores),
    celulas: chavesValidas(grade),
  };
}
