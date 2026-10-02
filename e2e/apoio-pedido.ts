import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

export type ItemSalvo = { produtoId: string; nome: string; quantidades: Record<string, number> };

/** Grava um pedido no localStorage antes da primeira página carregar (uma vez por aba, para sobreviver a recargas). */
export async function semearPedido(page: Page, itens: ItemSalvo[]) {
  const pedido = { versao: 1, itens, lojista: { loja: '', cnpj: '', cidade: '', uf: '', comprador: '', observacoes: '' } };
  await page.addInitScript((salvo) => {
    if (sessionStorage.getItem('pedido-semeado')) return;
    sessionStorage.setItem('pedido-semeado', 'sim');
    localStorage.setItem('ra-pedido-v1', salvo);
  }, JSON.stringify(pedido));
}

type Registro = { __abertos: string[]; __copiado: string | null };

/** window.open e a área de transferência só registram o que receberam: o WhatsApp não abre de verdade. */
export async function interceptarSaidas(page: Page) {
  await page.addInitScript(() => {
    const registro = window as unknown as Registro;
    registro.__abertos = [];
    registro.__copiado = null;
    window.open = ((url?: string | URL) => {
      registro.__abertos.push(String(url));
      return null;
    }) as typeof window.open;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (texto: string) => {
          registro.__copiado = texto;
        },
      },
    });
  });
}

export function linksAbertos(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as Registro).__abertos);
}

/**
 * Preenche e confere. Numa página recém-carregada, o React pode ainda não ter hidratado e descartar o valor: repete
 * até a confirmação aparecer. `fill` grava o valor inteiro, então repetir não soma nada.
 */
export async function preencherAteValer(campo: Locator, valor: string, confirmacao: Locator) {
  await expect(async () => {
    await campo.fill(valor);
    await expect(confirmacao).toBeVisible({ timeout: 1000 });
  }).toPass();
}

export async function semViolacoesGraves(page: Page) {
  const resultado = await new AxeBuilder({ page }).analyze();
  const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}
