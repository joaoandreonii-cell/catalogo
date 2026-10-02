import type { Cor, Eixo, Grade, Produto } from '../conteudo/esquemas';
import { chavesValidas } from './celulas';
import { rotuloValor } from './resumo';

export type FormaGrade = 'sem-eixos' | 'um-eixo' | 'dois-eixos';
export type ValorVisao = { id: string; rotulo: string; medida: string | null; ref: string | null; hex: string | null };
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

function eixoVisao(eixo: Eixo | null, cores: readonly Cor[]): EixoVisao | null {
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
    })),
  };
}

/** Grade de pedido (spec §8.5): forma, eixos com rótulos e as células que o lojista pode preencher. */
export function visaoDaGrade(produto: Produto, cores: readonly Cor[]): VisaoGrade {
  return {
    produtoId: produto.id,
    nome: produto.nome,
    forma: formaDaGrade(produto.grade),
    principal: eixoVisao(produto.grade.principal, cores),
    secundario: eixoVisao(produto.grade.secundario, cores),
    celulas: chavesValidas(produto.grade),
  };
}
