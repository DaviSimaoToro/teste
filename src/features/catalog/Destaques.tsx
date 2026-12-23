import { ArrowRight, ShoppingBag } from 'lucide-react';
import { kg, preco, reais } from '../cart/precos.ts';
import { useSacola } from '../cart/sacola.store.ts';
import { ComposicaoKit } from './ComposicaoKit.tsx';
import { dadosKit, selecionarDestaques } from './destaques.ts';
import { Foto } from './ProdutoCard.tsx';
import type { Produto } from './produto.model.ts';
import styles from './Destaques.module.css';

interface Props {
  produtos: Produto[];
  abrirProduto: (id: string) => void;
  abrirSacola: () => void;
}

interface ItemProps {
  produto: Produto;
  abrir: () => void;
}

function Kit({ produto, abrir, abrirSacola }: ItemProps & { abrirSacola: () => void }) {
  const quantidade = useSacola(s => s.quantidades[produto.id]);
  const definir = useSacola(s => s.definir);
  const { titulo, rendimento, porPessoa, valor } = dadosKit(produto);
  const itens = produto.componentes.length;
  const medidas = [
    produto.peso && `Mín. ${kg(produto.peso)} kg`,
    itens && `${itens}\u00a0${itens === 1 ? 'item' : 'itens'}`,
  ].filter(Boolean).join(' · ');
  return <div className={styles.kit}>
    <button className={styles.imagem} onClick={abrir} aria-label={`Ver ${produto.nome}`}>
      <Foto produto={produto} completa />
    </button>
    <div className={styles.titulo}>
      <div className={styles.rotulo}>Kit em destaque</div>
      <h3>{titulo}</h3>
      {(rendimento || medidas) && <p>{rendimento}{rendimento && medidas && <span> · </span>}{medidas}</p>}
    </div>
    <ComposicaoKit produto={produto} />
    <div className={styles.rodape}>
      <div className={styles.preco}>
        {produto.precoDe != null && produto.precoDe > valor && <s>{reais(produto.precoDe)}</s>}
        <strong>{reais(valor)}</strong>
        {porPessoa != null && <small>{reais(porPessoa)} por pessoa</small>}
      </div>
      <button className="link" onClick={abrir}>Ver detalhes</button>
      <button className={styles.comprar} onClick={() => {
        if (!quantidade) definir(produto.id, 1);
        abrirSacola();
      }}><ShoppingBag />{quantidade ? 'Ver na sacola' : 'Quero esse kit'}</button>
    </div>
  </div>;
}

function Oferta({ produto, abrir }: ItemProps) {
  const faixas = produto.faixas.filter(f => f.abatimento > 0);
  const unidade = produto.unidade === 'kg' ? 'peças' : 'unidades';
  return <button className={styles.oferta} onClick={abrir}>
    <span className={styles.miniatura}><Foto produto={produto} /></span>
    <span className={styles.chamada}>
      <span className={styles.rotulo}>{faixas.length ? 'Leve mais, pague menos' : 'Preço especial'}</span>
      <strong>{produto.nome}</strong>
    </span>
    <span className={styles.faixas}>
      {produto.precoDe != null && produto.precoDe > produto.preco && <span>
        <s>{reais(produto.precoDe)}/{produto.unidade}</s>
        <b>{reais(produto.preco)}/{produto.unidade}</b>
      </span>}
      {faixas.map(f => <span key={f.qtd_min}>
        A partir de {f.qtd_min} {unidade}
        <b>{reais(preco(produto, f.qtd_min))}/{produto.unidade}</b>
      </span>)}
    </span>
    <span className={styles.verOferta}>Ver oferta <ArrowRight /></span>
  </button>;
}

export function Destaques({ produtos, abrirProduto, abrirSacola }: Props) {
  const { kits, ofertas } = selecionarDestaques(produtos);
  if (!kits.length && !ofertas.length) return null;
  return <section className={styles.destaques} aria-label="Kits e ofertas da Kutz">
    {kits.map(p => <Kit key={p.id} produto={p} abrir={() => abrirProduto(p.id)} abrirSacola={abrirSacola} />)}
    {ofertas.map(p => <Oferta key={p.id} produto={p} abrir={() => abrirProduto(p.id)} />)}
  </section>;
}
