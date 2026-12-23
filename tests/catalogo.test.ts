import assert from 'node:assert/strict';
import test from 'node:test';
import { calcularItem, resumirSacola } from '../src/features/cart/precos.ts';
import { montarCatalogo } from '../src/features/catalog/catalogo.service.ts';
import { dadosKit, pesoComponente, selecionarDestaques } from '../src/features/catalog/destaques.ts';
import type { Catalogo } from '../src/features/catalog/produto.model.ts';
import { periodosDisponiveis } from '../src/features/checkout/agenda.ts';
import { formularioSchema } from '../src/features/checkout/pedido.model.ts';
import { mensagemPedido, montarPedido } from '../src/features/checkout/pedido.service.ts';
import { migrarSacola } from '../src/lib/persistencia.ts';

const id = '74bb5084-fa9c-421a-9917-a0d65f5b58a9';
const corte: Catalogo['catalogo'][number] = {
  id, nome: 'Picanha - Las Piedras', marca: 'Las Piedras', categoria: 'Bovino Angus', corte: 'Picanha',
  imagem_url: null, video_url: null, tipo_venda: 'quilo', is_kit: false,
  peso_medio: 1.085, peso_padrao: null, preco: 159, preco_de: null,
};
const produtos = montarCatalogo({
  catalogo: [corte], kits: [],
  faixas: [
    { produto_id: id, qtd_min: 3, abatimento: 4 },
    { produto_id: id, qtd_min: 2, abatimento: 2 },
  ],
});
const resumo = resumirSacola(produtos, { [id]: 2 });

test('preço por quilo aplica a maior faixa atingida antes de arredondar a linha', () => {
  assert.equal(resumo.total, 340.69);
  assert.equal(resumo.economia, 4.34);
  assert.equal(resumo.peso, 2.17);
  assert.equal(calcularItem(produtos[0], 4).valor, 672.7);
});

test('um kit é vendido por unidade, com componentes ordenados e sem multiplicar pelo peso', () => {
  const [kit] = montarCatalogo({
    catalogo: [{ ...corte, is_kit: true, tipo_venda: 'unidade', preco: 120, preco_de: 150 }],
    faixas: [],
    kits: [
      { kit_id: id, componente: 'B', ordem: 2, quantidade: 1 },
      { kit_id: id, componente: 'A', ordem: 1, quantidade: 2 },
    ],
  });
  assert.deepEqual(kit.componentes.map(c => c.componente), ['A', 'B']);
  assert.equal(calcularItem(kit, 2).valor, 240);
  assert.equal(calcularItem(kit, 2).economia, 60);
});

test('destaca kits uma vez e apenas ofertas com redução de preço', () => {
  const comum = { ...produtos[0], faixas: [], precoDe: corte.preco };
  const promocao = { ...comum, precoDe: 180 };
  const [kit] = montarCatalogo({
    catalogo: [{ ...corte, is_kit: true, preco_de: 200 }], faixas: [], kits: [],
  });
  const semDesconto = { ...comum, faixas: [{ produto_id: id, qtd_min: 2, abatimento: 0 }] };
  assert.deepEqual(selecionarDestaques([comum, semDesconto]), { kits: [], ofertas: [] });
  assert.deepEqual(selecionarDestaques([comum, kit, promocao, ...produtos]), {
    kits: [kit], ofertas: [promocao, produtos[0]],
  });
});

test('o destaque soma o peso das peças e só estima por pessoa com rendimento informado', () => {
  const [kit] = montarCatalogo({
    catalogo: [{ ...corte, is_kit: true, nome: 'Kit BBQ - 7 pessoas', preco: 299.9 }],
    faixas: [],
    kits: [{ kit_id: id, componente: 'Chuck Steak', ordem: 1, quantidade: 4, peso_padrao: 0.4 }],
  });
  assert.equal(pesoComponente(kit.componentes[0]), '1,6\u00a0kg');
  assert.equal(dadosKit(kit).porPessoa, 299.9 / 7);
  assert.equal(dadosKit({ ...kit, nome: 'Kit BBQ - 7 peças' }).porPessoa, null);
});

test('sacola legada combina IDs equivalentes e impede compra de itens indisponíveis', () => {
  const quantidades = migrarSacola([[60, 1], [id, 1], [31, 2], ['invalido', 4]]);
  assert.equal(quantidades[id], 2);
  const sacola = resumirSacola(produtos, quantidades);
  assert.equal(sacola.indisponiveis.length, 1);
  assert.throws(() => montarPedido(cliente, sacola), /sacola/);
});

test('agenda bloqueia domingo, período já iniciado e limita sábado e feriado', () => {
  const agora = { hoje: '2026-12-22', hora: 13, limite: '2027-01-21' };
  assert.deepEqual(periodosDisponiveis('2026-12-22', agora).map(p => p.id), ['fim_tarde']);
  assert.equal(periodosDisponiveis('2026-12-25', agora).at(-1)?.fim, 15);
  assert.equal(periodosDisponiveis('2026-12-26', agora).at(-1)?.fim, 15);
  assert.deepEqual(periodosDisponiveis('2026-12-27', agora), []);
  assert.deepEqual(periodosDisponiveis('2027-01-22', agora), []);
});

const cliente = formularioSchema.parse({
  primeira: 'nao', nome: 'Cliente Teste', telefone: '(11) 99999-9999', entrega: 'entrega',
  quando: 'sem', observacao: '', cpf: 'descartado', indicado_por: 'descartado',
});
test('recorrente não envia cadastro, preço local nem agendamento antigo', () => {
  const pedido = montarPedido(cliente, resumo);
  assert.deepEqual(pedido.itens, [{ id, qtd: 2 }]);
  assert.equal(pedido.primeira, null);
  assert.equal(pedido.data_entrega, null);
  assert.equal(pedido.periodo, null);
  const mensagem = mensagemPedido('K-TESTE', pedido, resumo);
  assert.doesNotMatch(mensagem, /CPF|descartado/);
  assert.match(mensagem, /340,69/);
  assert.match(mensagem, /2,17 kg/);
});

test('primeira compra exige cadastro, rejeita data inválida e descarta indicação de outra origem', () => {
  const primeira = { ...cliente, primeira: 'sim' };
  assert.equal(formularioSchema.safeParse(primeira).success, false);
  const cadastro = { ...primeira, cpf: '529.982.247-25', cep: '01001-000', logradouro: 'Rua A', numero: '1',
    bairro: 'Centro', cidade: 'São Paulo', estado: 'SP', origem: 'outro' };
  assert.equal(formularioSchema.safeParse({ ...cadastro, nascimento: '31/02/2000' }).success, false);
  const pedido = montarPedido(formularioSchema.parse({ ...cadastro, nascimento: '29/02/2000' }), resumo);
  assert.equal(pedido.primeira?.nascimento, '2000-02-29');
  assert.equal(pedido.primeira?.indicado_por, '');
});
