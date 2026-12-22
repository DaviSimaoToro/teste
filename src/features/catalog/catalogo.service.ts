import { consultarCatalogo } from '../../lib/supabase.ts';
import { catalogoSchema, type Catalogo, type Produto } from './produto.model.ts';
import { destaques } from './vitrine.ts';

const ordem = new Map([...destaques.values()].map((uuid, indice) => [uuid, indice]));

export function montarCatalogo({ catalogo, faixas, kits }: Catalogo): Produto[] {
  return catalogo.map((item): Produto => {
    const marca = item.marca || 'Kutz';
    const sufixo = ` - ${marca}`;
    const unidade = item.is_kit ? 'kit' : item.tipo_venda === 'quilo' ? 'kg' : 'un';
    const peso = item.peso_medio || item.peso_padrao;
    if (unidade === 'kg' && (!peso || peso <= 0)) throw new Error('Corte sem peso de referência.');
    return {
      id: item.id,
      nome: item.nome.endsWith(sufixo) ? item.nome.slice(0, -sufixo.length) : item.nome,
      marca,
      categoria: item.categoria || (item.is_kit ? 'Kits' : 'Outros'),
      corte: item.corte,
      unidade,
      peso,
      preco: item.preco,
      precoDe: item.preco_de,
      faixas: faixas.filter(f => f.produto_id === item.id).sort((a, b) => a.qtd_min - b.qtd_min),
      componentes: item.is_kit ? kits.filter(c => c.kit_id === item.id).sort((a, b) => a.ordem - b.ordem) : [],
      imagem: item.imagem_url,
      video: item.video_url,
    };
  }).sort((a, b) => (ordem.get(a.id) ?? ordem.size) - (ordem.get(b.id) ?? ordem.size));
}

export async function carregarCatalogo(signal: AbortSignal) {
  return montarCatalogo(catalogoSchema.parse(await consultarCatalogo(signal)));
}
