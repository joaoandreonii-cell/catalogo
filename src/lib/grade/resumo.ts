import type { Cor, Eixo, Grade, Produto, ValorEixo } from '../conteudo/esquemas';

export function rotuloValor(eixo: Eixo, valor: ValorEixo, cores: readonly Cor[]): string {
  if (eixo.tipo === 'cor') return cores.find((c) => c.id === valor.id)?.nome ?? valor.id;
  return valor.rotulo ?? valor.id;
}

export function faixaReferencias(p: Produto): string | null {
  const refs = (p.grade.principal?.valores ?? []).map((v) => v.ref).filter((r): r is string => Boolean(r));
  const distintas = new Set(refs);
  if (distintas.size === 1) return `REF. ${refs[0]}`;
  if (distintas.size > 1) return `REFS. ${refs[0]}–${refs[refs.length - 1]}`;
  return p.ref ? `REF. ${p.ref}` : null;
}

export type ResumoGrade = {
  nomePrincipal: string | null;
  principal: string | null;
  cores: Cor[];
  secundarioTexto: string | null;
};

function coresDoEixo(eixo: Eixo, cores: readonly Cor[]): Cor[] {
  return eixo.valores.map((v) => cores.find((c) => c.id === v.id)).filter((c): c is Cor => Boolean(c));
}

export function resumoGrade(grade: Grade, cores: readonly Cor[]): ResumoGrade {
  const resumo: ResumoGrade = { nomePrincipal: null, principal: null, cores: [], secundarioTexto: null };
  const { principal, secundario } = grade;
  if (principal) {
    resumo.nomePrincipal = principal.nome;
    if (principal.tipo === 'cor') {
      resumo.cores = coresDoEixo(principal, cores);
    } else {
      const rotulos = principal.valores.map((v) => rotuloValor(principal, v, cores));
      resumo.principal = rotulos.length > 1 ? `${rotulos[0]} a ${rotulos[rotulos.length - 1]}` : rotulos[0];
    }
  }
  if (secundario) {
    if (secundario.tipo === 'cor') resumo.cores = coresDoEixo(secundario, cores);
    else resumo.secundarioTexto = secundario.valores.map((v) => rotuloValor(secundario, v, cores)).join(' · ');
  }
  return resumo;
}
