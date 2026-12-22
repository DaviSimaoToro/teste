import { agoraNaLoja, somarDias } from './agenda.ts';

export const digitos = (texto: string) => texto.replace(/\D/g, '');
export const telefoneValido = (texto: string) => /^[1-9]{2}9?\d{8}$/.test(digitos(texto));

export function telefone(texto: string) {
  let numero = digitos(texto);
  if (numero.length >= 12 && numero.startsWith('55')) numero = numero.slice(2);
  return numero.replace(/^0/, '').slice(0, 11)
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{4,5})(\d{4})$/, '$1-$2');
}

export const mascaras = {
  telefone,
  indicado_tel: telefone,
  cpf: (valor: string) => digitos(valor).slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2').replace(/\.(\d{3})(\d)/, '.$1.$2').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'),
  cep: (valor: string) => digitos(valor).slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2'),
  nascimento: (valor: string) => digitos(valor).slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/\/(\d{2})(\d)/, '/$1/$2'),
  estado: (valor: string) => valor.toUpperCase(),
};

export function cpfValido(texto: string) {
  const cpf = digitos(texto);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  for (const indice of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < indice; i++) soma += Number(cpf[i]) * (indice + 1 - i);
    if ((soma * 10 % 11) % 10 !== Number(cpf[indice])) return false;
  }
  return true;
}

export function nascimentoValido(valor: string) {
  const dia = valor.split('/').reverse().join('-');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || dia < '1900-01-01' || dia > agoraNaLoja().hoje) return false;
  return Number.isFinite(Date.parse(dia)) && somarDias(dia, 0) === dia;
}
