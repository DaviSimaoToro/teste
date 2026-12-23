import { z } from 'zod';

const produtoSchema = z.object({
  id: z.uuid(),
  nome: z.string(),
  marca: z.string().nullable(),
  categoria: z.string().nullable(),
  corte: z.string().nullable(),
  is_kit: z.boolean(),
  tipo_venda: z.enum(['quilo', 'unidade']),
  peso_medio: z.number().nullable(),
  peso_padrao: z.number().nullable(),
  preco: z.number().nonnegative(),
  preco_de: z.number().nullable(),
  imagem_url: z.url().nullable(),
  video_url: z.url().nullable(),
});

const faixaSchema = z.object({
  produto_id: z.uuid(), qtd_min: z.number().positive(), abatimento: z.number().nonnegative(),
});
const componenteSchema = z.object({
  kit_id: z.uuid(), componente: z.string(), quantidade: z.number(), ordem: z.number(),
  peso_padrao: z.number().nullish(), peso_medio: z.number().nullish(),
});

export const catalogoSchema = z.object({
  catalogo: produtoSchema.array(),
  faixas: faixaSchema.array(),
  kits: componenteSchema.array(),
});

export type Catalogo = z.infer<typeof catalogoSchema>;
export interface Produto {
  id: string;
  nome: string;
  marca: string;
  categoria: string;
  corte: string | null;
  unidade: 'kit' | 'kg' | 'un';
  peso: number | null;
  preco: number;
  precoDe: number | null;
  faixas: Catalogo['faixas'];
  componentes: Catalogo['kits'];
  imagem: string | null;
  video: string | null;
}
