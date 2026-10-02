# Fontes do PDF

TTFs estáticos usados por `scripts/pdf/fontes.ts` para gerar os catálogos em PDF (spec §11). O site usa as mesmas famílias pelo `next/font/google`; estes arquivos servem só ao PDF, que não lê fontes variáveis.

Todas têm a licença SIL Open Font License 1.1, que permite usar, embutir e redistribuir as fontes. A licença de cada família fica ao lado delas e precisa acompanhá-las.

| Arquivo | Origem |
|---|---|
| `ArchivoExtraCondensed-ExtraBold.ttf`, `Archivo-Regular.ttf`, `Archivo-SemiBold.ttf` | github.com/Omnibus-Type/Archivo, pasta `fonts/ttf`, commit `211127690e8ff106c36c935f7e5e697114cff103` |
| `OFL-Archivo.txt` | `OFL.txt` do mesmo commit |
| `JetBrainsMono-Regular.ttf`, `JetBrainsMono-SemiBold.ttf` | github.com/JetBrains/JetBrainsMono, pasta `fonts/ttf`, tag `v2.304` |
| `OFL-JetBrainsMono.txt` | `OFL.txt` da mesma tag |

Para trocar uma fonte, baixe a nova versão da mesma origem, confira a licença e rode `npm run pdfs`.
