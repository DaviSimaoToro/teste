import type { Produto } from '../catalog/produto.model.ts';
import type { ItemSacola, Quantidades, Resumo } from './sacola.types.ts';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const reais = (valor: number) => moeda.format(valor);
export const kg = (peso: number) => peso.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const centavos = (valor: number) => Math.round(valor * 100);

export function preco(produto: Produto, qtd = 1) {
  const faixa = produto.faixas.findLast(f => qtd >= f.qtd_min);
  return Math.max(0, produto.preco - (faixa?.abatimento ?? 0));
}

export function calcularItem(produto: Produto, qtd = 1): ItemSacola {
  const peso = (produto.peso ?? 0) * qtd;
  const multiplicador = produto.unidade === 'kg' ? peso : qtd;
  const valor = centavos(preco(produto, qtd) * multiplicador);
  const original = centavos(Math.max(produto.precoDe ?? 0, produto.preco) * multiplicador);
  return { produto, qtd, peso, valor: valor / 100, economia: (original - valor) / 100 };
}

export function resumirSacola(produtos: Produto[], quantidades: Quantidades): Resumo {
  const porId = new Map(produtos.map(p => [p.id, p]));
  const itens: ItemSacola[] = [];
  const indisponiveis: string[] = [];
  for (const [id, qtd] of Object.entries(quantidades)) {
    const produto = porId.get(id);
    if (produto) itens.push(calcularItem(produto, qtd));
    else indisponiveis.push(id);
  }
  return {
    itens, indisponiveis,
    peso: itens.reduce((soma, item) => soma + item.peso, 0),
    total: itens.reduce((soma, item) => soma + centavos(item.valor), 0) / 100,
    economia: itens.reduce((soma, item) => soma + centavos(item.economia), 0) / 100,
  };
}
