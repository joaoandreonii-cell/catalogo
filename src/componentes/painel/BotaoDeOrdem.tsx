import { BOTAO_ICONE } from './classes';

type Props = {
  sentido: 'subir' | 'descer';
  /** O nome acessível, por exemplo "Subir o item 2 da ficha". */
  rotulo: string;
  /** O item já está na ponta da lista neste sentido. */
  naPonta: boolean;
  /** Desabilita de verdade (por exemplo, enquanto há busca ou filtro): aí o botão sai da ordem de foco. */
  desabilitado?: boolean;
  aoClicar: () => void;
};

/**
 * O botão ↑ ↓ das listas ordenáveis (alvo de 44 px). Na ponta ele fica `aria-disabled` e **não** `disabled`: quem ordena pelo
 * teclado acabou de acionar este botão, e um botão desabilitado perde o foco (que cairia no `body`). Assim o foco fica onde está
 * e o leitor de tela diz que não dá para ir mais longe.
 */
export function BotaoDeOrdem({ sentido, rotulo, naPonta, desabilitado = false, aoClicar }: Props) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      disabled={desabilitado}
      aria-disabled={naPonta || undefined}
      onClick={() => {
        if (!naPonta) aoClicar();
      }}
      className={BOTAO_ICONE}
    >
      <span aria-hidden="true">{sentido === 'subir' ? '↑' : '↓'}</span>
    </button>
  );
}
