const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const feriados = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
export const iso = (data: Date) => data.toISOString().slice(0, 10);
export const somarDias = (dia: string, quantidade: number) => iso(new Date(Date.parse(dia) + quantidade * 86400000));
export const dataCurta = (dia: string) => `${diasSemana[new Date(dia).getUTCDay()]}, ${dia.slice(8)}/${dia.slice(5, 7)}`;

export function agoraNaLoja() {
  const horario = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).format(new Date());
  const hoje = horario.slice(0, 10);
  return { hoje, hora: Number(horario.slice(11, 13)), limite: somarDias(hoje, 30) };
}

function sextaSanta(ano: number) {
  // Cálculo gregoriano da Páscoa, dois dias depois da Sexta-Feira Santa.
  const ciclo = ano % 19;
  const seculo = Math.floor(ano / 100);
  const lua = (19 * ciclo + seculo - Math.floor(seculo / 4) - Math.floor((8 * seculo + 13) / 25) + 15) % 30;
  const ajuste = (32 + 2 * (seculo % 4) + 2 * Math.floor(ano % 100 / 4) - lua - ano % 4) % 7;
  const marco = 22 + lua + ajuste - 7 * Math.floor((ciclo + 11 * lua + 22 * ajuste) / 451);
  return iso(new Date(Date.UTC(ano, 2, marco - 2)));
}

export function periodosDisponiveis(dia: string, agora = agoraNaLoja()) {
  const data = new Date(dia);
  const semana = data.getUTCDay();
  if (!semana || dia < agora.hoje || dia > agora.limite) return [];
  const reduzido = semana === 6 || feriados.includes(dia.slice(5)) || dia === sextaSanta(data.getUTCFullYear());
  return [
    { id: 'manha', nome: 'Manhã', inicio: 10, fim: 12 },
    { id: 'tarde', nome: 'Tarde', inicio: 13, fim: reduzido ? 15 : 16 },
    { id: 'fim_tarde', nome: 'Fim de tarde', inicio: 16, fim: 18 }
  ].filter(p => (!reduzido || p.inicio < 15) && (dia !== agora.hoje || p.inicio > agora.hora));
}

export type Periodo = ReturnType<typeof periodosDisponiveis>[number];
export const faixaHoraria = (periodo: Periodo) => `${periodo.inicio}h às ${periodo.fim}h`;
