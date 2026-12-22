import { createClient } from '@supabase/supabase-js';

export async function consultarCatalogo(signal: AbortSignal) {
  const db = createClient('https://nwpjzcfduwxvwmfgftmn.supabase.co', import.meta.env.VITE_SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const sinal = AbortSignal.any([signal, AbortSignal.timeout(9000)]);
  const [produtos, faixas, kits] = await Promise.all([
    db.from('v_catalogo').select('*').order('categoria').order('nome').abortSignal(sinal).throwOnError(),
    db.from('v_catalogo_faixas').select('*').abortSignal(sinal).throwOnError(),
    db.from('v_catalogo_kit').select('*').abortSignal(sinal).throwOnError(),
  ]);
  return { catalogo: produtos.data, faixas: faixas.data, kits: kits.data };
}
