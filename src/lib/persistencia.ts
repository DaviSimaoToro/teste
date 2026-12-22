import { z } from 'zod';
import { destaques } from '../features/catalog/vitrine.ts';
import type { Quantidades } from '../features/cart/sacola.types.ts';

const id = z.union([z.uuid(), z.number().int().nonnegative(), z.string().regex(/^antigo-\d+$/)]);
const sacola = z.array(z.tuple([id, z.number().int().positive()]).catch(['', 0]));

function migrarId(valor: number | string) {
  return typeof valor === 'number' ? destaques.get(valor) : valor;
}

export function migrarSacola(dados: unknown): Quantidades {
  const resultado: Quantidades = {};
  for (const [antigo, qtd] of sacola.catch([]).parse(dados)) {
    const uuid = migrarId(antigo);
    if (uuid) resultado[uuid] = (resultado[uuid] ?? 0) + qtd;
    else if (typeof antigo === 'number') resultado[`antigo-${antigo}`] = qtd;
  }
  return resultado;
}

export function recuperar(chave: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(`kutz:${chave}`) ?? '[]');
  } catch {
    return [];
  }
}

export function salvar(chave: string, dados: unknown) {
  try {
    localStorage.setItem(`kutz:${chave}`, JSON.stringify(dados));
  } catch {
    // Em navegação restrita a seleção permanece apenas na memória desta aba.
  }
}
