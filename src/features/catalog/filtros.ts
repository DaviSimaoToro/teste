import { calcularItem } from '../cart/precos.ts';
import type { Produto } from './produto.model.ts';

export const categorias = new Map([
  ['Todos', 'grade'], ['Bovino Angus', 'boi'], ['Bovino Wagyu', 'carne'], ['Suíno', 'porco'],
  ['Embutidos', 'linguica'], ['Kits', 'caixa'], ['Bebidas', 'copo'], ['Carvão', 'brasa'], ['Outros', 'outros'],
]);
export const precos = [
  { nome: 'Qualquer preço', ate: Infinity }, { nome: 'Até R$ 50', ate: 50 },
  { nome: 'R$ 50 a R$ 100', ate: 100 }, { nome: 'R$ 100 a R$ 200', ate: 200 },
  { nome: 'Acima de R$ 200', ate: Infinity },
];
export interface Filtros {
  categoria: string;
  corte: string[];
  marca: string[];
  faixa: number;
}
export const iniciais: Filtros = { categoria: 'Todos', corte: [], marca: [], faixa: 0 };
export const contar = (f: Filtros) => f.corte.length + f.marca.length + Number(!!f.faixa) + Number(f.categoria !== 'Todos');
const normalizar = (texto: string) => texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export function filtrar(produtos: Produto[], f: Filtros, termo: string, ordem: string) {
  const termos = normalizar(termo.trim()).split(/\s+/);
  const lista = produtos.filter(p => {
    if (f.categoria !== 'Todos' && f.categoria !== p.categoria) return false;
    if (f.corte.length && !f.corte.includes(p.corte ?? '')) return false;
    if (f.marca.length && !f.marca.includes(p.marca)) return false;
    if (f.faixa) {
      const { valor } = calcularItem(p);
      if (valor > precos[f.faixa].ate || (f.faixa > 1 && valor <= precos[f.faixa - 1].ate)) return false;
    }
    const texto = normalizar([p.nome, p.marca, p.corte, p.categoria].join(' '));
    return termos.every(t => texto.includes(t));
  });
  if (ordem === 'nome') return lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  if (ordem === 'menor' || ordem === 'maior') {
    const sentido = ordem === 'menor' ? 1 : -1;
    lista.sort((a, b) => sentido * (calcularItem(a).valor - calcularItem(b).valor));
  }
  return lista;
}
