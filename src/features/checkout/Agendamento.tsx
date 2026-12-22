import { useEffect, useRef, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { agoraNaLoja, dataCurta, faixaHoraria, iso, periodosDisponiveis } from './agenda.ts';
import type { Formulario } from './pedido.model.ts';
import styles from './Checkout.module.css';

function Calendario() {
  const { register, setValue, clearErrors, control } = useFormContext<Formulario>();
  const dia = useWatch({ control, name: 'data_entrega' });
  const lista = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (dia) lista.current?.scrollIntoView({ block: 'nearest' });
  }, [dia]);
  const agora = agoraNaLoja();
  const [mes, setMes] = useState(agora.hoje.slice(0, 7));
  const inicio = new Date(`${mes}-01`);
  const titulo = inicio.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const ultimo = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth() + 1, 0)).getUTCDate();
  const periodos = dia ? periodosDisponiveis(dia, agora) : [];
  function selecionar(data: string) {
    setValue('periodo', '');
    setValue('data_entrega', data);
    clearErrors(['data_entrega', 'periodo']);
  }
  function mudarMes(delta: number) {
    const data = new Date(inicio);
    data.setUTCMonth(data.getUTCMonth() + delta);
    setMes(iso(data).slice(0, 7));
    selecionar('');
  }
  return <>
    <input type="hidden" {...register('data_entrega')} />
    <div id={styles.calendario}>
      <div className="linha">
        <button type="button" aria-label="Mês anterior" onClick={() => mudarMes(-1)} disabled={mes === agora.hoje.slice(0, 7)}>‹</button>
        <strong aria-live="polite">{titulo.replace(' de ', ' ')}</strong>
        <button type="button" aria-label="Próximo mês" onClick={() => mudarMes(1)} disabled={mes === agora.limite.slice(0, 7)}>›</button>
      </div>
      <div className={styles.dias}>
        {[...'DSTQQSS'].map((letra, i) => <span key={i}>{letra}</span>)}
        {Array.from({ length: inicio.getUTCDay() }, (_, i) => <span key={`espaco${i}`} />)}
        {Array.from({ length: ultimo }, (_, i) => {
          const valor = `${mes}-${String(i + 1).padStart(2, '0')}`;
          return <button key={valor} type="button" aria-pressed={valor === dia} aria-label={dataCurta(valor)}
            aria-current={valor === agora.hoje ? 'date' : undefined} disabled={!periodosDisponiveis(valor, agora).length}
            onClick={() => selecionar(valor)}>{i + 1}</button>;
        })}
      </div>
    </div>
    {dia && <fieldset id={styles.periodos} key={dia} ref={lista}>
      <legend>Período · {dataCurta(dia)}</legend>
      {periodos.map(p => <label key={p.id} className={styles.escolha}>
        <input type="radio" {...register('periodo')} value={p.id} />{p.nome}<span>{faixaHoraria(p)}</span>
      </label>)}
    </fieldset>}
  </>;
}

export function Agendamento({ retirada }: { retirada: boolean }) {
  const { register, control } = useFormContext<Formulario>();
  const quando = useWatch({ control, name: 'quando' });
  return <fieldset>
    <legend>{retirada ? 'Quando quer retirar?' : 'Quando quer receber?'}</legend>
    <small>Segunda a sexta, das 10h às 18h · Sábados e feriados, das 10h às 15h.</small>
    <small>Para outro horário ou domingo, escolha “Sem data definida” e deixe uma observação.</small>
    <div className={styles.dupla}>
      <label className={styles.escolha}><input type="radio" {...register('quando')} value="data" />Escolher o dia</label>
      <label className={styles.escolha}><input type="radio" {...register('quando')} value="sem" />Sem data definida</label>
    </div>
    {quando === 'data' && <Calendario />}
  </fieldset>;
}
