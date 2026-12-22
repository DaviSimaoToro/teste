import { create } from 'zustand';
import { migrarSacola, recuperar, salvar } from '../../lib/persistencia.ts';
import type { Quantidades } from './sacola.types.ts';

interface Sacola {
  quantidades: Quantidades;
  definir: (id: string, qtd: number) => void;
  limpar: () => void;
}

export const useSacola = create<Sacola>(set => ({
  quantidades: migrarSacola(recuperar('sacola')),
  definir: (id, qtd) => set(atual => {
    const quantidades = { ...atual.quantidades };
    if (qtd > 0) quantidades[id] = qtd;
    else delete quantidades[id];
    return { quantidades };
  }),
  limpar: () => set({ quantidades: {} }),
}));

useSacola.subscribe(({ quantidades }) => salvar('sacola', Object.entries(quantidades)));
