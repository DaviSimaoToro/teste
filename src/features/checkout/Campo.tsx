import type { ComponentProps } from 'react';
import { useFormContext } from 'react-hook-form';
import type { Formulario } from './pedido.model.ts';
import { mascaras } from './validacao.ts';

type Props = Omit<ComponentProps<'input'>, 'name'> & { name: keyof Formulario };

export function Campo({ name, ...props }: Props) {
  const { register, formState: { errors } } = useFormContext<Formulario>();
  const registro = register(name);
  return <input {...props} {...registro} aria-invalid={!!errors[name]} onChange={event => {
    if (name in mascaras) event.target.value = mascaras[name as keyof typeof mascaras](event.target.value);
    void registro.onChange(event);
  }} />;
}
