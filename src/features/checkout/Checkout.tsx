import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CircleCheck } from 'lucide-react';
import { useRef } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Dialogo } from '../../components/Dialogo.tsx';
import { kg, reais } from '../cart/precos.ts';
import type { Resumo } from '../cart/sacola.types.ts';
import { Agendamento } from './Agendamento.tsx';
import { Cadastro } from './Cadastro.tsx';
import { Campo } from './Campo.tsx';
import { formularioSchema, PedidoRecusado, type Confirmacao, type Formulario } from './pedido.model.ts';
import { registrarPedido } from './pedido.service.ts';
import styles from './Checkout.module.css';

interface Props {
  resumo: Resumo;
  confirmacao?: Confirmacao;
  confirmar: (resultado: Confirmacao) => void;
  fechar: () => void;
}

function PedidoConfirmado({ codigo, mensagem }: Confirmacao) {
  return <div className={styles.confirmacao}>
    <CircleCheck />
    <h3>Pedido {codigo} registrado</h3>
    <p>Falta só um passo: envie seu pedido pelo WhatsApp. A equipe da Kutz vai conferir o estoque, confirmar o valor final pelo peso real das peças e combinar a entrega ou retirada.</p>
    <a className="primario" href={`https://wa.me/5511992249523?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noopener noreferrer">
      Enviar pedido no WhatsApp <ArrowRight />
    </a>
  </div>;
}

export default function Checkout({ resumo, confirmacao, confirmar, fechar }: Props) {
  const form = useForm<Formulario>({
    resolver: zodResolver(formularioSchema), shouldUnregister: true,
    defaultValues: { entrega: 'entrega' },
  });
  const { register, watch, formState: { errors, isSubmitting } } = form;
  const primeira = watch('primeira') === 'sim';
  const retirada = watch('entrega') === 'retirada';
  const enviando = useRef(false);
  const erro = errors.root?.registro?.message ?? Object.values(errors).find(e => e?.message)?.message;
  async function enviar(dados: Formulario) {
    if (enviando.current) return;
    enviando.current = true;
    try {
      confirmar(await registrarPedido(dados, resumo));
    } catch (erro) {
      const message = erro instanceof PedidoRecusado ? erro.message : 'Registro não confirmado. Consulte a Kutz antes de tentar novamente para evitar duplicidade.';
      if (erro instanceof PedidoRecusado && erro.campo && Object.hasOwn(dados, erro.campo)) {
        form.setError(erro.campo as keyof Formulario, { message }, { shouldFocus: true });
      } else form.setError('root.registro', { message });
    } finally {
      enviando.current = false;
    }
  }
  return <Dialogo id={styles.checkout} titulo="Fechar pedido" bloqueado={isSubmitting} fechar={fechar}>
    <div id={styles.etapa}>
      {confirmacao ? <PedidoConfirmado {...confirmacao} /> : <FormProvider {...form}>
        <form id={styles.fechamento} noValidate inert={isSubmitting} onSubmit={form.handleSubmit(enviar)}>
          <div className="corpo">
            <div className={`linha ${styles.totais}`}>
              <span>{resumo.itens.length} {resumo.itens.length === 1 ? 'item' : 'itens'} · ~{kg(resumo.peso)} kg</span>
              <strong>≈ {reais(resumo.total)}</strong>
            </div>
            <fieldset>
              <legend>É sua primeira compra na Kutz?</legend>
              <div className={styles.dupla}>
                <label className={styles.escolha}><input type="radio" {...register('primeira')} value="sim" />Sim, é a primeira</label>
                <label className={styles.escolha}><input type="radio" {...register('primeira')} value="nao" />Já comprei antes</label>
              </div>
            </fieldset>
            <fieldset>
              <label>{primeira ? 'Nome completo' : 'Seu nome'}
                <Campo name="nome" autoComplete="name" maxLength={100} placeholder={primeira ? 'Nome e sobrenome' : 'Como podemos te chamar?'} required />
              </label>
              <label>Seu WhatsApp
                <Campo name="telefone" type="tel" autoComplete="tel-national" placeholder="(11) 98765-4321" required />
                <small>O mesmo número de onde você vai mandar o pedido.</small>
              </label>
              <fieldset>
                <legend>Como prefere receber?</legend>
                <div className={styles.dupla}>
                  <label className={styles.escolha}><input type="radio" {...register('entrega')} value="entrega" />Entrega</label>
                  <label className={styles.escolha}><input type="radio" {...register('entrega')} value="retirada" />Vou retirar</label>
                </div>
                {retirada && <small>Rua Giuseppe Braido, 74, Boa Vista, São Caetano do Sul, SP.</small>}
              </fieldset>
            </fieldset>
            <Agendamento retirada={retirada} />
            <label>Observação (opcional)
              <textarea {...register('observacao')} maxLength={500} rows={2} placeholder="Horário especial, interfone, outra pessoa vai retirar..." />
            </label>
            {primeira && <Cadastro retirada={retirada} />}
            <small>O total é estimado pelo peso médio. A equipe confirma o peso real, o estoque e a entrega pelo WhatsApp.</small>
          </div>
          <div className="rodape">
            <div id={styles.erroPedido} role="alert">{erro}</div>
            <button type="submit" className="primario" disabled={isSubmitting}>{isSubmitting ? 'Registrando...' : 'Confirmar pedido'}</button>
          </div>
        </form>
      </FormProvider>}
    </div>
  </Dialogo>;
}
