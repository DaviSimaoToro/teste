import { calcularItem, kg } from '../cart/precos.ts';
import type { Produto } from './produto.model.ts';

export function selecionarDestaques(produtos: Produto[]) {
  const kits = produtos.filter(p => p.unidade === 'kit');
  const ofertas = produtos.filter(p => p.unidade !== 'kit' &&
    ((p.precoDe ?? 0) > p.preco || p.faixas.some(f => f.abatimento > 0)));
  return { kits, ofertas };
}

export function dadosKit(produto: Produto) {
  // O catálogo informa o rendimento no nome, não em uma coluna separada.
  const sufixo = /\s*[-–—]\s*(\d+)\s+pessoas?$/i;
  const pessoas = Number(produto.nome.match(sufixo)?.[1]);
  const { valor } = calcularItem(produto);
  return {
    titulo: pessoas ? produto.nome.replace(sufixo, '') : produto.nome,
    rendimento: pessoas ? `Serve ${pessoas} ${pessoas === 1 ? 'pessoa' : 'pessoas'}` : null,
    porPessoa: pessoas ? valor / pessoas : null,
    valor,
  };
}

export function pesoComponente(item: Produto['componentes'][number]) {
  const peso = (item.peso_medio || item.peso_padrao || 0) * item.quantidade;
  if (!peso) return null;
  return peso < 1 ? `${Math.round(peso * 1000)} g` : `${kg(peso)} kg`;
}
