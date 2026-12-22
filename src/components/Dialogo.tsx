import { X } from 'lucide-react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

interface Props {
  id: string;
  titulo: string;
  painel?: boolean;
  semTitulo?: boolean;
  bloqueado?: boolean;
  fechar: () => void;
  children: ReactNode;
}

export function Dialogo({ id, titulo, painel, semTitulo, bloqueado, fechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialogo = ref.current!;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);
  const botao = <button type="button" data-fechar="" aria-label={`Fechar ${titulo}`} disabled={bloqueado} onClick={fechar}><X /></button>;
  return (
    <dialog id={id} ref={ref} className={painel ? 'painel' : ''} aria-label={titulo}
      onCancel={event => {
        event.preventDefault();
        if (!bloqueado) fechar();
      }}
      onClick={event => {
        if (bloqueado || event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) fechar();
      }}>
      {semTitulo ? botao : <div className="linha cabecalho"><h2>{titulo}</h2>{botao}</div>}
      {children}
    </dialog>
  );
}
