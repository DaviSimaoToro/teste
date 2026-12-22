import { ChevronDown, LayoutGrid, X } from 'lucide-react';
import { useState } from 'react';
import { categorias, contar, iniciais, precos, type Filtros } from './filtros.ts';
import type { Produto } from './produto.model.ts';

interface Props {
  filtros: Filtros;
  alterar: (valores: Filtros) => void;
}

export function IconeCategoria({ nome }: { nome: string }) {
  if (nome === 'Todos') return <LayoutGrid />;
  return <svg aria-hidden="true"><use href={`${import.meta.env.BASE_URL}assets/categorias.svg#${categorias.get(nome) ?? 'outros'}`} /></svg>;
}

export function FiltrosCatalogo({ produtos, filtros, alterar }: Props & { produtos: Produto[] }) {
  const [expandido, expandir] = useState(false);
  const nomes = new Set([...categorias.keys(), ...produtos.map(p => p.categoria)]);
  const opcoes = (campo: 'corte' | 'marca') => [...new Set(produtos.map(p => p[campo]).filter((v): v is string => !!v))];
  const cortes = opcoes('corte');
  const marcas = opcoes('marca').sort((a, b) => a.localeCompare(b, 'pt-BR'));
  function opcao(campo: 'corte' | 'marca', valor: string, indice: number) {
    const selecionados = filtros[campo];
    const ativo = selecionados.includes(valor);
    return <label key={valor} hidden={campo === 'corte' && !expandido && indice >= 6 && !ativo}>
      <input type="checkbox" name={campo} checked={ativo} onChange={() => alterar({
        ...filtros, [campo]: ativo ? selecionados.filter(v => v !== valor) : [...selecionados, valor],
      })} />{valor}
    </label>;
  }
  return <div id="filtros">
    <div className="linha">
      <h2>Categorias</h2>
      {!!contar(filtros) && <button className="limpar" onClick={() => alterar(iniciais)}>Limpar filtros</button>}
    </div>
    <nav id="categorias" aria-label="Categorias">
      {[...nomes].map(nome => {
        const total = produtos.filter(p => nome === 'Todos' || p.categoria === nome).length;
        return total > 0 && <button key={nome} aria-pressed={nome === filtros.categoria}
          onClick={() => alterar({ ...filtros, categoria: nome })}>
          <IconeCategoria nome={nome} />{nome}<span>{total}</span>
        </button>;
      })}
    </nav>
    {!!cortes.length && <details open>
      <summary>Tipo de corte <ChevronDown /></summary>
      <div className="chips">{cortes.map((v, i) => opcao('corte', v, i))}</div>
      {cortes.length > 6 && <button className="link" id="expandir" aria-expanded={expandido} onClick={() => expandir(!expandido)}>
        {expandido ? 'Ver menos' : 'Ver todos os cortes'}
      </button>}
    </details>}
    <details open>
      <summary>Preço por item <ChevronDown /></summary>
      <div className="opcoes">{precos.map(({ nome }, indice) =>
        <label key={nome}><input type="radio" name="preco" checked={indice === filtros.faixa}
          onChange={() => alterar({ ...filtros, faixa: indice })} />{nome}</label>)}</div>
    </details>
    <details>
      <summary>Marca <ChevronDown /></summary>
      <div className="opcoes">{marcas.map((v, i) => opcao('marca', v, i))}</div>
    </details>
  </div>;
}

export function Selecionados({ filtros, alterar, mostrarCategoria }: Props & { mostrarCategoria: boolean }) {
  const chips = (['corte', 'marca'] as const).flatMap(campo => filtros[campo].map(valor => ({
    chave: `${campo}-${valor}`, valor, limpar: { ...filtros, [campo]: filtros[campo].filter(v => v !== valor) },
  })));
  if (filtros.faixa) chips.push({ chave: 'preco', valor: precos[filtros.faixa].nome, limpar: { ...filtros, faixa: 0 } });
  if (mostrarCategoria && filtros.categoria !== 'Todos') {
    chips.push({ chave: 'categoria', valor: filtros.categoria, limpar: { ...filtros, categoria: 'Todos' } });
  }
  if (!chips.length) return null;
  return <div id="selecionados">
    {chips.map(({ chave, valor, limpar }) => <button data-remover="" key={chave} aria-label={`Remover ${valor}`} onClick={() => alterar(limpar)}>{valor}<X /></button>)}
    <button className="link" onClick={() => alterar(iniciais)}>Limpar filtros</button>
  </div>;
}
