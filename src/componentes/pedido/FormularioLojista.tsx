import type { ChangeEvent } from 'react';
import { LIMITE_OBSERVACOES, UFS, type CampoLojista, type DadosLojista, type ErrosLojista } from '@/lib/pedido/lojista';

type Props = { dados: DadosLojista; erros: ErrosLojista; aoMudar: (campo: CampoLojista, valor: string) => void };
type Elemento = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const ROTULO = 'block font-mono text-[11px] uppercase text-cinza';
const CAMPO =
  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta placeholder:text-cinza aria-[invalid=true]:border-erro';

/** Exemplos dentro das caixas: somem quando a pessoa digita; o rótulo continua em cima. A UF não tem. */
const EXEMPLOS_LOJISTA: Partial<Record<CampoLojista, string>> = {
  loja: 'Ex.: Agropecuária Boa Vista',
  cnpj: 'Ex.: 12.345.678/0001-90',
  cidade: 'Ex.: Chapecó',
  comprador: 'Ex.: Maria Souza',
  observacoes: 'Ex.: prazo de entrega, transportadora, forma de pagamento',
};

/** As observações do pedido (spec §8.7): valem por pedido, com ou sem login. O pedido de quem entrou só tem este campo. */
export function CampoObservacoes({ valor, erro, aoMudar }: { valor: string; erro?: string; aoMudar: (valor: string) => void }) {
  return (
    <div>
      <label htmlFor="lojista-observacoes" className={ROTULO}>
        Observações (opcional)
      </label>
      <textarea
        id="lojista-observacoes"
        name="observacoes"
        value={valor}
        placeholder={EXEMPLOS_LOJISTA.observacoes}
        aria-invalid={erro ? true : undefined}
        aria-describedby={['lojista-observacoes-contador', erro ? 'lojista-observacoes-erro' : null].filter(Boolean).join(' ')}
        onChange={(e) => aoMudar(e.target.value)}
        rows={3}
        maxLength={LIMITE_OBSERVACOES}
        className={`${CAMPO} py-2`}
      />
      <p id="lojista-observacoes-contador" className="mt-1 text-right font-mono text-[11px] text-cinza">
        {valor.length}/{LIMITE_OBSERVACOES}
      </p>
      {erro && (
        <p id="lojista-observacoes-erro" className="mt-1 text-sm text-erro">
          {erro}
        </p>
      )}
    </div>
  );
}

/** Campos do lojista (spec §8.7). Os ids `lojista-<campo>` recebem o foco quando há erro. */
export function FormularioLojista({ dados, erros, aoMudar }: Props) {
  function ligar(campo: CampoLojista, descricao?: string) {
    const erro = erros[campo] ? `lojista-${campo}-erro` : undefined;
    const descritoPor = [descricao, erro].filter(Boolean).join(' ') || undefined;
    return {
      id: `lojista-${campo}`,
      name: campo,
      value: dados[campo],
      placeholder: EXEMPLOS_LOJISTA[campo],
      'aria-invalid': erros[campo] ? true : undefined,
      'aria-describedby': descritoPor,
      onChange: (e: ChangeEvent<Elemento>) => aoMudar(campo, e.target.value),
    };
  }

  function erro(campo: CampoLojista) {
    return erros[campo] ? (
      <p id={`lojista-${campo}-erro`} className="mt-1 text-sm text-erro">
        {erros[campo]}
      </p>
    ) : null;
  }

  return (
    <div className="grid gap-4">
      <div>
        <label htmlFor="lojista-loja" className={ROTULO}>
          Nome da loja ou razão social
        </label>
        <input {...ligar('loja')} type="text" required autoComplete="organization" className={CAMPO} />
        {erro('loja')}
      </div>
      <div>
        <label htmlFor="lojista-cnpj" className={ROTULO}>
          CNPJ (opcional)
        </label>
        <input
          {...ligar('cnpj', 'lojista-cnpj-dica')}
          type="text"
          autoCapitalize="characters"
          spellCheck={false}
          className={`${CAMPO} font-mono`}
        />
        <p id="lojista-cnpj-dica" className="mt-1 text-xs text-cinza">
          Só números ou letras e números, com ou sem pontuação.
        </p>
        {erro('cnpj')}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-3">
        <div className="min-w-0">
          <label htmlFor="lojista-cidade" className={ROTULO}>
            Cidade
          </label>
          <input {...ligar('cidade')} type="text" required autoComplete="address-level2" className={CAMPO} />
          {erro('cidade')}
        </div>
        <div>
          <label htmlFor="lojista-uf" className={ROTULO}>
            UF
          </label>
          <select {...ligar('uf')} required autoComplete="address-level1" className={CAMPO}>
            <option value="">—</option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          {erro('uf')}
        </div>
      </div>
      <div>
        <label htmlFor="lojista-comprador" className={ROTULO}>
          Contato
        </label>
        <input {...ligar('comprador')} type="text" required autoComplete="name" className={CAMPO} />
        {erro('comprador')}
      </div>
      <CampoObservacoes valor={dados.observacoes} erro={erros.observacoes} aoMudar={(valor) => aoMudar('observacoes', valor)} />
    </div>
  );
}
