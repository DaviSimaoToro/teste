import { CirclePlay, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Dialogo } from '../../components/Dialogo.tsx';
import { preco, reais } from '../cart/precos.ts';
import { useSacola } from '../cart/sacola.store.ts';
import { Compra, Foto, Medida } from './ProdutoCard.tsx';
import type { Produto } from './produto.model.ts';
import styles from './Catalogo.module.css';

interface Props {
  produto: Produto;
  fechar: () => void;
  abrirSacola: () => void;
}

function Video({ produto, fechar }: Pick<Props, 'produto' | 'fechar'>) {
  const [erro, setErro] = useState(false);
  return <Dialogo id="preparo" titulo="Como preparar" fechar={fechar}>
    <div id="player">
      {erro ? <p role="alert">Não foi possível carregar o vídeo. Feche e tente novamente.</p> :
        <video src={produto.video ?? undefined} controls playsInline autoPlay aria-label={`Como preparar ${produto.nome}`} onError={() => setErro(true)} />}
    </div>
  </Dialogo>;
}

export function Detalhe({ produto, fechar, abrirSacola }: Props) {
  const [video, exibirVideo] = useState(false);
  const [aviso, setAviso] = useState('');
  const quantidade = useSacola(s => s.quantidades[produto.id]);
  const definir = useSacola(s => s.definir);
  async function compartilhar() {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: produto.nome, url });
      else {
        await navigator.clipboard.writeText(url);
        setAviso('Link copiado');
      }
    } catch (erro) {
      if (!(erro instanceof DOMException && erro.name === 'AbortError')) setAviso('Copie o link da barra de endereço.');
    }
  }
  return <>
    <Dialogo id="detalhe" titulo={produto.nome} semTitulo fechar={fechar}>
      <div className="foto">
        <Foto produto={produto} completa />
        <button className={styles.compartilhar} aria-live="polite" onClick={compartilhar}><Share2 />{aviso || 'Compartilhar'}</button>
        {produto.video && <button className="selo-video" onClick={() => exibirVideo(true)}><CirclePlay />Como preparar</button>}
      </div>
      <div className="corpo">
        <div className="marca">{produto.marca}</div><h2>{produto.nome}</h2>
        <p><Medida produto={produto} /></p>
        {produto.unidade === 'kg' && <p>Preço estimado por peça. O valor final é calculado pelo peso real na separação.</p>}
        {!!produto.faixas.length && <p>{produto.faixas.map(f =>
          `A partir de ${f.qtd_min} ${produto.unidade === 'kg' ? 'peças' : 'unidades'}: ${reais(preco(produto, f.qtd_min))}/${produto.unidade}.`).join(' ')}</p>}
        {!!produto.componentes.length && <><h3>O que vem no kit</h3>
          <p>{produto.componentes.map(c => <span key={c.ordem}>{c.quantidade} × {c.componente}<br /></span>)}</p></>}
        <Compra produto={produto} />
        <button className="primario" onClick={() => {
          if (!quantidade) definir(produto.id, 1);
          fechar();
          abrirSacola();
        }}>{quantidade ? 'Ver sacola' : 'Adicionar à sacola'}</button>
      </div>
    </Dialogo>
    {video && <Video produto={produto} fechar={() => exibirVideo(false)} />}
  </>;
}
