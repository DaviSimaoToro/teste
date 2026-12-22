import { z } from 'zod';
import { periodosDisponiveis } from './agenda.ts';
import { cpfValido, digitos, nascimentoValido, telefoneValido } from './validacao.ts';

export const origens = {
  instagram: 'Instagram', grupo_whatsapp: 'Grupo do WhatsApp', indicacao: 'Recomendação', outro: 'Outro',
};

const opcional = z.string().trim().optional();
const estados = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
export const formularioSchema = z.object({
  primeira: z.enum(['sim', 'nao'], { error: 'Escolha se é a sua primeira compra.' }),
  nome: z.string().trim().min(2, 'Informe seu nome.').max(100),
  telefone: z.string().refine(telefoneValido, 'Confira seu WhatsApp com DDD.'),
  entrega: z.enum(['entrega', 'retirada']),
  quando: z.enum(['sem', 'data'], { error: 'Escolha o dia ou marque “Sem data definida”.' }),
  data_entrega: opcional, periodo: opcional,
  observacao: z.string().trim().max(500),
  cpf: opcional, cep: opcional, logradouro: opcional, numero: opcional, complemento: opcional,
  bairro: opcional, cidade: opcional, estado: opcional, nascimento: opcional,
  origem: z.enum(['', 'instagram', 'grupo_whatsapp', 'indicacao', 'outro']).optional(),
  indicado_por: opcional, indicado_tel: opcional,
}).superRefine((dados, ctx) => {
  const erro = (campo: keyof typeof dados, message: string) =>
    ctx.addIssue({ code: 'custom', path: [campo], message });
  if (dados.quando === 'data') {
    if (!dados.data_entrega) erro('data_entrega', 'Escolha um dia no calendário.');
    else if (!periodosDisponiveis(dados.data_entrega).some(p => p.id === dados.periodo)) {
      erro('periodo', 'Escolha um período que ainda não começou.');
    }
  }
  if (dados.primeira !== 'sim') return;
  if (dados.nome.split(/\s+/).filter(parte => /\p{L}/u.test(parte)).length < 2) {
    erro('nome', 'Informe nome e sobrenome para a nota fiscal.');
  }
  if (!cpfValido(dados.cpf ?? '')) erro('cpf', 'Confira os números do CPF.');
  if (digitos(dados.cep ?? '').length !== 8) erro('cep', 'O CEP deve ter 8 números.');
  for (const campo of ['logradouro', 'numero', 'bairro', 'cidade'] as const) {
    if (!dados[campo]) erro(campo, 'Complete o endereço para a nota fiscal.');
  }
  if (!estados.includes(dados.estado ?? '')) erro('estado', 'Confira a sigla do estado.');
  if (dados.nascimento && !nascimentoValido(dados.nascimento)) erro('nascimento', 'Confira a data de nascimento (DD/MM/AAAA).');
  if (dados.origem === 'indicacao' && dados.indicado_tel && !telefoneValido(dados.indicado_tel)) {
    erro('indicado_tel', 'Confira o telefone de quem indicou.');
  }
});

export type Formulario = z.infer<typeof formularioSchema>;
export const respostaSchema = z.object({
  ok: z.boolean().optional(), codigo: z.string().min(1).optional(),
  erro: z.string().optional(), campo: z.string().optional(),
});
export interface Confirmacao {
  codigo: string;
  mensagem: string;
}

export class PedidoRecusado extends Error {
  readonly campo?: string;
  constructor(mensagem: string, campo?: string) {
    super(mensagem);
    this.campo = campo;
  }
}
