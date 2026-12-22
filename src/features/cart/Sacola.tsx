import { ArrowRight } from 'lucide-react';
import { Dialogo } from '../../components/Dialogo.tsx';
import { Descricao, Foto } from '../catalog/ProdutoCard.tsx';
import { preco, reais } from './precos.ts';
import { Quantidade } from './Quantidade.tsx';
import { useSacola } from './sacola.store.ts';
import type { Resumo } from './sacola.types.ts';

interface Props {
  resumo: Resumo;
  fechar: () => void;
  checkout: () => void;
  retomar?: () => void;
}

export function Sacola({ resumo, fechar, checkout, retomar }: Props) {
  const definir = useSacola(s => s.definir);
  const { indisponiveis, itens, total } = resumo;
  const vazia = !indisponiveis.length && !itens.length;
  return <Dialogo id="pedido" titulo="Minha sacola" painel fechar={fechar}>
    <div className="corpo">
      {vazia && <div className="vazio"><h3>Sua sacola está vazia</h3><button className="link" onClick={fechar}>Explorar o catálogo</button></div>}
      {retomar && <p><button className="link" onClick={retomar}>Retomar envio pelo WhatsApp</button></p>}
      {indisponiveis.map(id => <div className="linha" key={id}>
        <p>Produto fora do catálogo</p><button className="link" onClick={() => definir(id, 0)}>Remover</button>
      </div>)}
      {itens.map(({ produto, qtd, valor }) => {
        const atual = preco(produto, qtd);
        return <div className="item" key={produto.id}>
          <div className="foto"><Foto produto={produto} /></div>
          <div>
            <Descricao produto={produto} />
            {atual < produto.preco && <small>Preço por volume: {reais(atual)}/{produto.unidade}</small>}
            <div className="linha"><Quantidade produto={produto} /><strong>{reais(valor)}</strong></div>
          </div>
        </div>;
      })}
    </div>
    {!vazia && <div id="resumo" className="rodape">
      <div className="linha"><b>Subtotal estimado</b><strong>{reais(total)}</strong></div>
      {indisponiveis.length ? <p>Remova os produtos indisponíveis para continuar.</p> : <>
        <p>O valor final depende do peso das peças e da entrega. A Kutz confirma o total pelo WhatsApp.</p>
        <button className="primario" onClick={checkout}>Fechar pedido <ArrowRight /></button>
      </>}
    </div>}
  </Dialogo>;
}
