import { ArrowRight, ChevronDown, LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Dialogo } from '../../components/Dialogo.tsx';
import { Header } from '../../components/Header.tsx';
import { Destaques } from './Destaques.tsx';
import { contar, filtrar, iniciais, type Filtros } from './filtros.ts';
import { FiltrosCatalogo, Selecionados } from './FiltrosCatalogo.tsx';
import { ProdutoCard } from './ProdutoCard.tsx';
import type { Produto } from './produto.model.ts';
import styles from './Catalogo.module.css';

interface Props {
  produtos: Produto[];
  carregando: boolean;
  erro: boolean;
  recarregar: () => void;
  abrirProduto: (id: string) => void;
  abrirSacola: () => void;
  total: number;
}

export function Catalogo({ produtos, carregando, erro, recarregar, abrirProduto, abrirSacola, total }: Props) {
  const [termo, buscar] = useState('');
  const [filtros, setFiltros] = useState(iniciais);
  const [ordem, ordenar] = useState('destaques');
  const [lista, setLista] = useState(false);
  const [gaveta, setGaveta] = useState(false);
  const [ajuda, setAjuda] = useState(false);
  const barra = useRef<HTMLDivElement>(null);
  const resultado = filtrar(produtos, filtros, termo, ordem);
  const ativos = contar(filtros);
  const titulo = filtros.categoria === 'Todos' ? 'Todos os produtos' : filtros.categoria;
  const tamanho = resultado.length;
  useEffect(() => {
    const media = matchMedia('(min-width: 901px)');
    const fechar = () => { if (media.matches) setGaveta(false); };
    media.addEventListener('change', fechar);
    return () => media.removeEventListener('change', fechar);
  }, []);
  function inicio() {
    const elemento = barra.current;
    if (elemento && elemento.getBoundingClientRect().top < (document.querySelector('header')?.offsetHeight ?? 0)) {
      elemento.scrollIntoView();
    }
  }
  function alterar(valor: Filtros) {
    setFiltros(valor);
    if (!gaveta) inicio();
  }
  function reiniciar() {
    buscar('');
    alterar(iniciais);
  }
  const seletor = <FiltrosCatalogo filtros={filtros} produtos={produtos} alterar={alterar} />;
  return <>
    <Header ajuda={ajuda} setAjuda={setAjuda} termo={termo} buscar={texto => { buscar(texto); inicio(); }}
      total={total} abrirSacola={abrirSacola} disponivel={!erro && !carregando} />
    <main className="largura">
      <aside aria-label="Filtros de produtos">{!gaveta && seletor}</aside>
      <section aria-labelledby="titulo">
        <div className="barra" ref={barra}>
          <div className="resultado" aria-live="polite">
            <h2 id="titulo">{termo.trim() ? 'Resultados da busca' : titulo}</h2>
            <span id="quantidade">{carregando ? 'Carregando...' : !erro && `${tamanho} ${tamanho === 1 ? 'item' : 'itens'}`}</span>
          </div>
          <button className="filtrar" disabled={carregando || erro} onClick={() => setGaveta(true)}>
            <SlidersHorizontal />Filtros{!!ativos && ` (${ativos})`}
          </button>
          <label className="ordem">
            <span>Ordenar por:</span>
            <select aria-label="Ordenar por" value={ordem} onChange={e => ordenar(e.target.value)}>
              <option value="destaques">Destaques</option><option value="menor">Menor preço</option>
              <option value="maior">Maior preço</option><option value="nome">Nome (A–Z)</option>
            </select><ChevronDown />
          </label>
          <div className="exibicao">
            <button aria-label="Ver em grade" data-modo="grade" aria-pressed={!lista} onClick={() => setLista(false)}><LayoutGrid /></button>
            <button aria-label="Ver em lista" aria-pressed={lista} onClick={() => setLista(true)}><List /></button>
          </div>
        </div>
        <Selecionados filtros={filtros} alterar={alterar} mostrarCategoria={!!termo} />
        {!carregando && !erro && !termo.trim() && !ativos && !lista && ordem === 'destaques' &&
          <Destaques produtos={produtos} abrirProduto={abrirProduto} abrirSacola={abrirSacola} />}
        <div id="produtos" className={lista ? 'lista' : ''} aria-busy={carregando}>
          {carregando ? Array.from({ length: 6 }, (_, i) =>
            <article key={i} className={styles.carregando} aria-hidden="true"><div className="foto" /><span /><span /></article>)
            : erro ? <div className="vazio" role="alert"><p>Não foi possível carregar o catálogo.</p>
              <button className="link" onClick={recarregar}>Tentar novamente</button></div>
            : tamanho ? resultado.map(p => <ProdutoCard key={p.id} produto={p} abrir={() => abrirProduto(p.id)} />)
            : <div className="vazio">
              <h3>Nenhum produto encontrado</h3>
              <p>Tente outro termo ou remova os filtros.</p>
              <button className="link" onClick={reiniciar}>Ver todos os produtos</button>
            </div>}
        </div>
      </section>
    </main>
    <footer><div className="largura"><span>Kutz Prime Beef · São Caetano do Sul, SP</span>
      <button onClick={() => setAjuda(true)}>Entrega, retirada e pagamento <ArrowRight /></button></div></footer>
    {gaveta && <Dialogo id="gaveta" painel titulo="Filtros" fechar={() => setGaveta(false)}>
      <div className="corpo">{seletor}</div>
      <div className="rodape"><button className="primario" onClick={() => { setGaveta(false); inicio(); }}>
        Ver {tamanho} {tamanho === 1 ? 'produto' : 'produtos'}
      </button></div>
    </Dialogo>}
  </>;
}
