import { CirclePlay } from 'lucide-react';
import { useState } from 'react';
import { calcularItem, kg, reais } from '../cart/precos.ts';
import { Quantidade } from '../cart/Quantidade.tsx';
import { IconeCategoria } from './FiltrosCatalogo.tsx';
import type { Produto } from './produto.model.ts';

const fotos = import.meta.glob<string>('../../assets/{produtos,vitrine}/*.webp', { eager: true, query: '?url', import: 'default' });
interface Props { produto: Produto }

export function Foto({ produto, completa }: Props & { completa?: boolean }) {
  const [tentativa, setTentativa] = useState(0);
  const arquivo = produto.imagem && new URL(produto.imagem).pathname.split('/').pop()?.replace(/\.jpg$/i, '.webp');
  const fontes = [
    !completa && fotos[`../../assets/vitrine/${arquivo}`],
    fotos[`../../assets/produtos/${arquivo}`],
    produto.imagem,
  ].filter(Boolean);
  const src = fontes[tentativa];
  if (!src) return <span className="sem-foto"><IconeCategoria nome={produto.categoria} />Sem foto</span>;
  return <img loading="lazy" src={src} onError={() => setTentativa(tentativa + 1)} alt={`${produto.nome} — ${produto.marca}`} />;
}

export function Medida({ produto }: Props) {
  const { peso, unidade } = produto;
  const medida = peso && (peso < 1 ? `${Math.round(peso * 1000)}\u00a0g` : `${kg(peso)}\u00a0kg`);
  return <>{produto.categoria}{!!medida && <> <span>·</span> {unidade === 'kit' ? 'Mín.' : 'Aprox.'}&nbsp;{medida}</>}</>;
}

export function Descricao({ produto }: Props) {
  return <>
    <div className="marca">{produto.marca}</div><h3>{produto.nome}</h3>
    <div className="medida"><Medida produto={produto} /></div>
  </>;
}

export function Compra({ produto }: Props) {
  const porPeso = produto.unidade === 'kg';
  return <div className="compra">
    <div className="preco">
      {produto.precoDe != null && produto.precoDe > produto.preco && <small>De {reais(produto.precoDe)}/{produto.unidade}</small>}
      <strong>{porPeso && '≈ '}{reais(calcularItem(produto).valor)}</strong><span> / {porPeso ? 'peça' : produto.unidade}</span>
      {porPeso && <small>{reais(produto.preco)}/kg</small>}
    </div>
    <Quantidade produto={produto} />
  </div>;
}

export function ProdutoCard({ produto, abrir }: Props & { abrir: () => void }) {
  return <article>
    <div className="foto">
      <Foto produto={produto} />
      {produto.video && <span className="selo-video"><CirclePlay />Vídeo</span>}
    </div>
    <div className="dados">
      <Descricao produto={produto} />
      <button className="abrir" onClick={abrir} aria-label={`Ver ${produto.nome}, ${produto.marca}${produto.video ? ' e vídeo' : ''}`} />
      <Compra produto={produto} />
    </div>
  </article>;
}
