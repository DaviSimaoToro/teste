import { kg, reais } from '../cart/precos.ts';
import type { Resumo } from '../cart/sacola.types.ts';
import { dataCurta, faixaHoraria, periodosDisponiveis } from './agenda.ts';
import { origens, PedidoRecusado, respostaSchema, type Confirmacao, type Formulario } from './pedido.model.ts';
import { digitos, telefone } from './validacao.ts';

export function montarPedido(dados: Formulario, resumo: Resumo) {
  if (!resumo.itens.length || resumo.indisponiveis.length) throw new Error('Confira os itens da sacola.');
  const nome = dados.nome.replace(/\s+/g, ' ');
  const agendado = dados.quando === 'data';
  const indicacao = dados.origem === 'indicacao';
  return {
    nome, telefone: dados.telefone, entrega: dados.entrega, observacao: dados.observacao, site: '',
    data_entrega: agendado ? dados.data_entrega : null,
    periodo: agendado ? dados.periodo : null,
    itens: resumo.itens.map(({ produto, qtd }) => ({ id: produto.id, qtd })),
    primeira: dados.primeira === 'sim' ? {
      nome_completo: nome, cpf: dados.cpf, cep: dados.cep, logradouro: dados.logradouro, numero: dados.numero,
      complemento: dados.complemento ?? '', bairro: dados.bairro, cidade: dados.cidade, estado: dados.estado,
      nascimento: dados.nascimento?.split('/').reverse().join('-') ?? '', origem: dados.origem ?? '',
      indicado_por: indicacao ? dados.indicado_por ?? '' : '',
      indicado_tel: indicacao ? digitos(dados.indicado_tel ?? '') : '',
    } : null,
  };
}

export function mensagemPedido(codigo: string, pedido: ReturnType<typeof montarPedido>, resumo: Resumo) {
  const cadastro = pedido.primeira;
  const retirada = pedido.entrega === 'retirada';
  const dia = pedido.data_entrega;
  const periodo = dia && periodosDisponiveis(dia, { hoje: dia, limite: dia, hora: 0 }).find(p => p.id === pedido.periodo);
  const linhas = [
    `*Pedido ${codigo} — Kutz Prime Beef*`,
    `${cadastro ? 'Nome completo' : 'Nome'}: ${pedido.nome}`,
    retirada ? '🏪 Vou retirar' : '🛵 Entrega',
    dia && periodo ? `📅 ${dataCurta(dia)} · ${periodo.nome} (${faixaHoraria(periodo)})` : '📅 Sem data definida',
    '',
  ];
  for (const { produto, qtd, peso, valor } of resumo.itens) {
    const porPeso = produto.unidade === 'kg';
    const unidade = porPeso ? 'peça' : produto.unidade === 'kit' ? 'kit' : 'unidade';
    const marca = produto.nome.includes(produto.marca) || produto.unidade === 'kit' ? '' : ` - ${produto.marca}`;
    linhas.push(`- ${qtd} ${unidade}${qtd === 1 ? '' : 's'} ${produto.nome}${marca}${porPeso ? ` (~${kg(peso)} kg)` : ''} — ${reais(valor)}`);
  }
  linhas.push('', `Peso aproximado: ~${kg(resumo.peso)} kg`);
  if (resumo.economia > 0) linhas.push(`Economia com promoções: *${reais(resumo.economia)}*`);
  linhas.push(`Total aproximado: *${reais(resumo.total)}*`);
  if (pedido.observacao) linhas.push(`Obs.: ${pedido.observacao}`);
  if (cadastro) {
    const { logradouro, numero, complemento, bairro, cidade, estado, cep, cpf, nascimento, origem, indicado_por, indicado_tel } = cadastro;
    linhas.push('', '*Primeira compra: meus dados*',
      `${retirada ? 'Endereço para a nota fiscal' : 'Endereço de entrega'}: ${logradouro}, ${numero}${complemento ? ` - compl. ${complemento}` : ''} - ${bairro}, ${cidade}/${estado}`,
      `CEP: ${cep}`, `CPF: ${cpf}`);
    if (nascimento) linhas.push(`Nascimento: ${nascimento.split('-').reverse().join('/')}`);
    if (origem) linhas.push(`Como conheceu: ${origens[origem]}${indicado_por ? ` (${indicado_por})` : ''}`);
    if (indicado_tel) linhas.push(`Telefone de quem indicou: ${telefone(indicado_tel)}`);
  }
  return [...linhas, '', 'O valor final pode mudar conforme o peso real das peças.', 'Pode confirmar meu pedido?'].join('\n');
}

export async function registrarPedido(dados: Formulario, resumo: Resumo): Promise<Confirmacao> {
  const pedido = montarPedido(dados, resumo);
  const resposta = await fetch('/api/catalogo/pedido', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pedido), signal: AbortSignal.timeout(25000),
  });
  const retorno = respostaSchema.parse(await resposta.json());
  if (!resposta.ok || !retorno.ok || !retorno.codigo) {
    throw new PedidoRecusado(retorno.erro || 'A Kutz não confirmou o pedido. Confira os dados.', retorno.campo);
  }
  return { codigo: retorno.codigo, mensagem: mensagemPedido(retorno.codigo, pedido, resumo) };
}
