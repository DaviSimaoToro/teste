import type { Produto } from '../catalog/produto.model.ts';

export type Quantidades = Record<string, number>;
export interface ItemSacola {
  produto: Produto;
  qtd: number;
  peso: number;
  valor: number;
  economia: number;
}
export interface Resumo {
  itens: ItemSacola[];
  indisponiveis: string[];
  peso: number;
  total: number;
  economia: number;
}
