'use client';

import { CAMPOS_DO_CLIENTE, type CampoDoCliente, type DadosDoCliente, type ErrosDoCliente } from '@/lib/clientes/dados';
import { UFS } from '@/lib/pedido/lojista';
import { CAMPO, ROTULO } from './classes';

type Props = {
  /** Os ids ficam `<prefixo>-<campo>`: a tela põe o foco no primeiro campo com erro. */
  prefixo: string;
  dados: DadosDoCliente;
  erros: ErrosDoCliente;
  aoMudar: (campo: CampoDoCliente, valor: string) => void;
  /** Campos que aparecem mas não se editam (em Minha conta, o e-mail e o CNPJ), com a dica de quem muda. */
  somenteLeitura?: Partial<Record<CampoDoCliente, string>>;
};

/** A largura de cada campo na grade de 6 colunas do computador (no celular, um embaixo do outro), como na ficha do painel. */
const LARGURA: Record<CampoDoCliente, string> = {
  razaoSocial: 'sm:col-span-3',
  nomeFantasia: 'sm:col-span-3',
  cnpj: 'sm:col-span-2',
  contato: 'sm:col-span-2',
  email: 'sm:col-span-2',
  cep: 'sm:col-span-2',
  rua: 'sm:col-span-3',
  numero: 'sm:col-span-1',
  complemento: 'sm:col-span-3',
  bairro: 'sm:col-span-3',
  cidade: 'sm:col-span-4',
  uf: 'sm:col-span-2',
};

/** Os 12 campos do cadastro no site (spec da fase 8, §7.2), com o preenchimento automático do navegador e os exemplos em cinza. */
export function CamposDoCliente({ prefixo, dados, erros, aoMudar, somenteLeitura = {} }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-6">
      {CAMPOS_DO_CLIENTE.map(({ campo, rotulo, obrigatorio, maximo, exemplo, autoComplete, inputMode }) => {
        const id = `${prefixo}-${campo}`;
        const erro = erros[campo];
        const dica = somenteLeitura[campo];
        const descricao = [dica ? `${id}-dica` : null, erro ? `${id}-erro` : null].filter(Boolean).join(' ') || undefined;
        const comum = {
          id,
          name: campo,
          value: dados[campo],
          autoComplete,
          'aria-invalid': erro ? true : undefined,
          'aria-describedby': descricao,
          className: `${CAMPO} ${campo === 'cnpj' ? 'font-mono' : ''}`,
          onChange: (e: { target: { value: string } }) => aoMudar(campo, e.target.value),
        };
        return (
          <div key={campo} className={`min-w-0 ${LARGURA[campo]}`}>
            <label htmlFor={id} className={ROTULO}>
              {rotulo}
              {obrigatorio ? '' : ' (opcional)'}
            </label>
            {campo === 'uf' ? (
              <select {...comum}>
                <option value="">—</option>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            ) : (
              <input
                {...comum}
                type={campo === 'email' ? 'email' : 'text'}
                inputMode={inputMode}
                maxLength={maximo}
                placeholder={exemplo}
                readOnly={dica !== undefined}
                autoCapitalize={campo === 'cnpj' ? 'characters' : undefined}
                spellCheck={campo === 'email' || campo === 'cnpj' ? false : undefined}
              />
            )}
            {dica && (
              <p id={`${id}-dica`} className="mt-1 text-xs text-cinza">
                {dica}
              </p>
            )}
            {erro && (
              <p id={`${id}-erro`} className="mt-1 text-sm text-erro">
                {erro}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
