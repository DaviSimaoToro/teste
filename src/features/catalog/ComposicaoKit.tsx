import { pesoComponente } from './destaques.ts';
import type { Produto } from './produto.model.ts';
import styles from './Destaques.module.css';

export function ComposicaoKit({ produto }: { produto: Produto }) {
  if (!produto.componentes.length) return null;
  return <ul className={styles.itens} aria-label="O que vem no kit">
    {produto.componentes.map(item => {
      const peso = pesoComponente(item);
      return <li key={item.ordem}>
        <span>{item.quantidade !== 1 && <b>{item.quantidade}× </b>}{item.componente}</span>
        {peso && <small>≈ {peso}</small>}
      </li>;
    })}
  </ul>;
}
