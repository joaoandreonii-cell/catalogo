import type { Cor, Eixo, Grade, Produto, ValorEixo } from '../conteudo/esquemas';
import { ID_SORTIDAS, ROTULO_SORTIDAS, temSortidas } from './sortidas';

export function rotuloValor(eixo: Eixo, valor: ValorEixo, cores: readonly Cor[]): string {
  if (eixo.tipo === 'cor') return valor.id === ID_SORTIDAS ? ROTULO_SORTIDAS : (cores.find((c) => c.id === valor.id)?.nome ?? valor.id);
  return valor.rotulo ?? valor.id;
}

/** Até quantos itens a lista aparece inteira ("Polipropileno · Couro"); acima disso, só a faixa do primeiro ao último. */
export const LIMITE_DA_LISTA = 3;

/** "A · B · C" com até 3 itens; com mais, "A<entre>Z" (a faixa de hoje: "Nº 02 a Nº 13", "1593–1782"). */
function listaOuFaixa(itens: readonly string[], entre: string): string {
  if (itens.length <= LIMITE_DA_LISTA) return itens.join(' · ');
  return `${itens[0]}${entre}${itens[itens.length - 1]}`;
}

export function faixaReferencias(p: Produto): string | null {
  const refs = [...new Set((p.grade.principal?.valores ?? []).map((v) => v.ref).filter((r): r is string => Boolean(r)))];
  if (refs.length === 1) return `REF. ${refs[0]}`;
  if (refs.length > 1) return `REFS. ${listaOuFaixa(refs, '–')}`;
  return p.ref ? `REF. ${p.ref}` : null;
}

export type ResumoGrade = {
  nomePrincipal: string | null;
  principal: string | null;
  cores: Cor[];
  secundarioTexto: string | null;
  /** O eixo de cor tem as Sortidas (duas cores ou mais): a lista de cores termina com "ou sortidas". */
  sortidas: boolean;
};

function coresDoEixo(eixo: Eixo, cores: readonly Cor[]): Cor[] {
  return eixo.valores.map((v) => cores.find((c) => c.id === v.id)).filter((c): c is Cor => Boolean(c));
}

export function resumoGrade(grade: Grade, cores: readonly Cor[]): ResumoGrade {
  const { principal, secundario } = grade;
  const resumo: ResumoGrade = { nomePrincipal: null, principal: null, cores: [], secundarioTexto: null, sortidas: temSortidas(principal) || temSortidas(secundario) };
  if (principal) {
    resumo.nomePrincipal = principal.nome;
    if (principal.tipo === 'cor') {
      resumo.cores = coresDoEixo(principal, cores);
    } else {
      resumo.principal = listaOuFaixa(principal.valores.map((v) => rotuloValor(principal, v, cores)), ' a ');
    }
  }
  if (secundario) {
    if (secundario.tipo === 'cor') resumo.cores = coresDoEixo(secundario, cores);
    else resumo.secundarioTexto = secundario.valores.map((v) => rotuloValor(secundario, v, cores)).join(' · ');
  }
  return resumo;
}
