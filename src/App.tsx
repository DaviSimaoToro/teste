import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Dialogo } from './components/Dialogo.tsx';
import { Sacola } from './features/cart/Sacola.tsx';
import { resumirSacola } from './features/cart/precos.ts';
import { useSacola } from './features/cart/sacola.store.ts';
import { Catalogo } from './features/catalog/Catalogo.tsx';
import { carregarCatalogo } from './features/catalog/catalogo.service.ts';
import { Detalhe } from './features/catalog/Detalhe.tsx';
import type { Confirmacao } from './features/checkout/pedido.model.ts';

const Checkout = lazy(() => import('./features/checkout/Checkout.tsx'));
const idNaUrl = () => new URLSearchParams(location.search).get('produto');

export function App() {
  const consulta = useQuery({ queryKey: ['catalogo'], queryFn: ({ signal }) => carregarCatalogo(signal) });
  const produtos = consulta.data ?? [];
  const [id, setId] = useState(idNaUrl);
  const [painel, setPainel] = useState<'sacola' | 'checkout' | 'confirmacao' | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao>();
  const { quantidades, limpar } = useSacola();
  const total = Object.values(quantidades).reduce((soma, qtd) => soma + qtd, 0);
  const resumo = resumirSacola(produtos, quantidades);
  const produto = produtos.find(p => p.id === id);

  useEffect(() => {
    function navegar() {
      setId(idNaUrl());
      setPainel(null);
    }
    window.addEventListener('popstate', navegar);
    return () => window.removeEventListener('popstate', navegar);
  }, []);
  function abrirProduto(uuid: string) {
    const url = new URL(location.href);
    url.searchParams.set('produto', uuid);
    history.pushState({ detalhe: true }, '', url);
    setId(uuid);
  }
  function fecharProduto() {
    const url = new URL(location.href);
    url.searchParams.delete('produto');
    history.replaceState(null, '', url);
    setId(null);
  }
  const abrirSacola = () => setPainel('sacola');
  return <>
    <Catalogo produtos={produtos} carregando={consulta.isFetching} erro={consulta.isError}
      recarregar={() => consulta.refetch()} abrirProduto={abrirProduto} abrirSacola={abrirSacola} total={total} />
    {produto && <Detalhe key={produto.id} produto={produto} fechar={fecharProduto} abrirSacola={abrirSacola} />}
    {id && consulta.isSuccess && !produto && <Dialogo id="indisponivel" titulo="Produto indisponível" fechar={fecharProduto}>
      <div className="corpo"><button className="link" onClick={fecharProduto}>Ver catálogo</button></div>
    </Dialogo>}
    {painel === 'sacola' && <Sacola resumo={resumo} fechar={() => setPainel(null)}
      checkout={() => setPainel('checkout')} retomar={confirmacao && (() => setPainel('confirmacao'))} />}
    {(painel === 'checkout' || painel === 'confirmacao') && <Suspense fallback={
      <Dialogo id="abrindo" titulo="Abrindo pedido..." fechar={abrirSacola}><div /></Dialogo>
    }>
      <Checkout resumo={resumo} confirmacao={painel === 'confirmacao' ? confirmacao : undefined}
        fechar={() => setPainel(painel === 'checkout' ? 'sacola' : null)}
        confirmar={dados => {
          setConfirmacao(dados);
          setPainel('confirmacao');
          limpar();
        }} />
    </Suspense>}
  </>;
}
