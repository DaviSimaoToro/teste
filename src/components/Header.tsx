import { ArrowRight, ChevronDown, MapPin, Search, ShoppingBag, Snowflake } from 'lucide-react';
import { Dialogo } from './Dialogo.tsx';
import styles from './Header.module.css';

interface Props {
  termo: string;
  buscar: (texto: string) => void;
  total: number;
  abrirSacola: () => void;
  disponivel: boolean;
  ajuda: boolean;
  setAjuda: (aberta: boolean) => void;
}

export function Header({ termo, buscar, total, abrirSacola, disponivel, ajuda, setAjuda }: Props) {
  return <>
    <header>
      <div className={`largura ${styles.topo}`}>
        <a className={styles.logo} href="./"><img src={`${import.meta.env.BASE_URL}assets/kutz.webp`} alt="Kutz Prime Beef on Demand" /></a>
        <label className={styles.pesquisa}>
          <Search />
          <input type="search" aria-label="Buscar no catálogo" autoComplete="off" placeholder="Buscar cortes, marcas, kits..."
            value={termo} onChange={e => buscar(e.target.value)} />
        </label>
        <button className={styles.local} onClick={() => setAjuda(true)}>
          <MapPin /><span>Entrega e retirada<strong>São Caetano do Sul</strong></span><ChevronDown className={styles.pequeno} />
        </button>
        <button className={styles.sacola} disabled={!disponivel} onClick={abrirSacola} aria-label={`Sacola: ${total} ${total === 1 ? 'item' : 'itens'}`}>
          <ShoppingBag /><span>Sacola</span><b>{total}</b>
        </button>
      </div>
    </header>
    <section className="capa">
      <div className="largura">
        <h1>Catálogo de carnes</h1>
        <div className="subtitulo">
          <span><Snowflake />Cortes premium congelados</span>
          <button onClick={() => setAjuda(true)}>Como pedir <ArrowRight /></button>
        </div>
      </div>
    </section>
    {ajuda && <Dialogo id="ajuda" titulo="Como pedir" fechar={() => setAjuda(false)}>
      <div className="corpo">
        <p>Monte sua sacola e escolha “Fechar pedido”. Preencha seus dados, escolha a entrega ou retirada e confirme. Com o código em mãos, envie seu pedido pelo WhatsApp.</p>
        <h3>Entrega e retirada</h3>
        <p>Entregamos em São Caetano do Sul e região. A taxa depende do endereço. Para retirar, vá à Rua Giuseppe Braido, 74, Boa Vista, São Caetano do Sul, SP.</p>
        <p>Segunda a sexta, das 10h às 18h.<br />Sábados e feriados, das 10h às 15h.</p>
        <h3>Pesos e pagamento</h3>
        <p>As carnes são congeladas. Para cortes vendidos por quilo, calculamos uma estimativa pelo peso médio. A equipe confirma o peso, a disponibilidade e o total antes do pagamento por Pix, cartão ou dinheiro.</p>
        <a className="link" href="https://wa.me/5511992249523" target="_blank" rel="noopener">Falar com a Kutz no WhatsApp <ArrowRight /></a>
      </div>
    </Dialogo>}
  </>;
}
