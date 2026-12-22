import { useEffect, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Campo } from './Campo.tsx';
import { origens, type Formulario } from './pedido.model.ts';
import { digitos } from './validacao.ts';
import styles from './Checkout.module.css';

function Cep() {
  const { control, getValues, setValue } = useFormContext<Formulario>();
  const cep = digitos(useWatch({ control, name: 'cep' }) ?? '');
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    if (cep.length !== 8) return;
    const controle = new AbortController();
    const antes = getValues();
    setAviso('Buscando endereço...');
    async function consultar() {
      try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
          signal: AbortSignal.any([controle.signal, AbortSignal.timeout(6000)]),
        });
        const endereco = await resposta.json();
        if (!resposta.ok || endereco.erro) throw new Error();
        if (controle.signal.aborted) return;
        const campos = { logradouro: 'logradouro', bairro: 'bairro', cidade: 'localidade', estado: 'uf' } as const;
        for (const nome of Object.keys(campos) as (keyof typeof campos)[]) {
          if (getValues(nome) === antes[nome]) setValue(nome, endereco[campos[nome]] || '');
        }
        setAviso('Confira o endereço e complete o número.');
      } catch {
        if (!controle.signal.aborted) setAviso('Não foi possível consultar o CEP. Preencha o endereço manualmente.');
      }
    }
    void consultar();
    return () => controle.abort();
  }, [cep, getValues, setValue]);
  return <label>CEP<Campo name="cep" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" required />
    <small aria-live="polite">{cep.length === 8 ? aviso : 'Digite o CEP para completar o endereço.'}</small>
  </label>;
}

export function Cadastro({ retirada }: { retirada: boolean }) {
  const { register, control, setValue } = useFormContext<Formulario>();
  const origem = useWatch({ control, name: 'origem' });
  return <div id={styles.cadastro}>
    <fieldset>
      <legend>Dados para a nota fiscal</legend>
      <small>Obrigatórios na primeira compra, inclusive para retirada.</small>
      <label>CPF<Campo name="cpf" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" required /></label>
      <h3>{retirada ? 'Endereço para a nota fiscal' : 'Endereço de entrega'}</h3>
      <Cep />
      <label>Rua / Avenida<Campo name="logradouro" maxLength={120} autoComplete="address-line1" required /></label>
      <div className={`${styles.dupla} ${styles.numero}`}>
        <label>Número<Campo name="numero" maxLength={20} placeholder="123" required /></label>
        <label>Complemento (opcional)<Campo name="complemento" maxLength={60} placeholder="Apto, bloco, casa..." /></label>
      </div>
      <label>Bairro<Campo name="bairro" maxLength={60} required /></label>
      <div className={`${styles.dupla} ${styles.cidade}`}>
        <label>Cidade<Campo name="cidade" maxLength={60} autoComplete="address-level2" required /></label>
        <label>UF<Campo name="estado" maxLength={2} autoComplete="address-level1" required /></label>
      </div>
    </fieldset>
    <fieldset id={styles.opcional}>
      <legend>Opcional</legend>
      <label>Data de nascimento
        <Campo name="nascimento" inputMode="numeric" placeholder="DD/MM/AAAA" autoComplete="bday" />
        <small>🎁 Para te enviar promoções personalizadas.</small>
      </label>
      <fieldset id={styles.origens}>
        <legend>Como conheceu a Kutz?</legend>
        <input type="hidden" {...register('origem')} />
        <div className="chips">
          {(Object.keys(origens) as (keyof typeof origens)[]).map(id =>
            <button key={id} type="button" className={styles.escolha} aria-pressed={origem === id}
              onClick={() => setValue('origem', origem === id ? '' : id)}>{origens[id]}</button>)}
        </div>
      </fieldset>
      {origem === 'indicacao' && <fieldset id={styles.indicacao}>
        <label>Quem recomendou? (opcional)<Campo name="indicado_por" maxLength={80} autoComplete="off" /></label>
        <label>Telefone de quem indicou (opcional)<Campo type="tel" name="indicado_tel" autoComplete="off" /></label>
      </fieldset>}
    </fieldset>
  </div>;
}
