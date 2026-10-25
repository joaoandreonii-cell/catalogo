import type { DadosDoCliente } from './dados';

/** Um cadastro completo e válido, como alguém digitaria (com pontuação e espaços), só para os testes. */
export const CLIENTE_VALIDO: DadosDoCliente = {
  razaoSocial: 'Agropecuária Boa Vista Ltda',
  nomeFantasia: 'Boa Vista Agro',
  cnpj: '11.222.333/0001-81',
  contato: 'Maria Souza',
  email: 'Compras@BoaVista.com.br ',
  cep: '89665-000',
  rua: 'Rua Fortunato Melotto',
  numero: '297',
  complemento: '',
  bairro: 'Centro',
  cidade: 'Capinzal',
  uf: 'SC',
};

/** Outro cadastro válido, com outro e-mail; `mudanca` troca o que o teste precisar. */
export function outroCliente(mudanca: Partial<DadosDoCliente> = {}): DadosDoCliente {
  return {
    ...CLIENTE_VALIDO,
    razaoSocial: 'Pet Shop Exemplo Ltda',
    nomeFantasia: '',
    cnpj: '11.444.777/0001-61',
    contato: 'João Lima',
    email: 'joao@petexemplo.com.br',
    cidade: 'Chapecó',
    ...mudanca,
  };
}
