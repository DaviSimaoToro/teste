import { Minus, Plus } from 'lucide-react';
import type { Produto } from '../catalog/produto.model.ts';
import { useSacola } from './sacola.store.ts';

export function Quantidade({ produto }: { produto: Produto }) {
  const { id, nome } = produto;
  const qtd = useSacola(s => s.quantidades[id] ?? 0);
  const definir = useSacola(s => s.definir);
  return <div data-quantidade={id} className={qtd ? 'contador' : ''}>
    {qtd > 0 && <>
      <button data-menos="" onClick={() => definir(id, qtd - 1)} aria-label={`Diminuir quantidade de ${nome}`}><Minus /></button>
      <span>{qtd}</span>
    </>}
    <button data-mais="" onClick={() => definir(id, qtd + 1)} aria-label={`Adicionar ${nome} à sacola`}><Plus /></button>
  </div>;
}
