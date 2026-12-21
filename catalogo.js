const $ = seletor => document.querySelector(seletor);
const icone = nome => `<svg aria-hidden="true"><use href="#${nome}"/></svg>`;
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const reais = valor => moeda.format(valor);
const normalizar = texto => texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const porId = new Map(produtos.map(produto => [produto.id, produto]));
const categorias = [
  ['Todos', 'grade'], ['Bovino Angus', 'boi'], ['Bovino Wagyu', 'carne'],
  ['Suíno', 'porco'], ['Embutidos', 'linguica'], ['Kits', 'caixa'],
  ['Bebidas', 'copo'], ['Carvão', 'brasa'], ['Outros', 'outros']
];
const faixas = [
  ['Qualquer preço', () => true],
  ['Até R$ 50', valor => valor <= 50],
  ['R$ 50 a R$ 100', valor => valor > 50 && valor <= 100],
  ['R$ 100 a R$ 200', valor => valor > 100 && valor <= 200],
  ['Acima de R$ 200', valor => valor > 200]
];
const opcoes = campo => [...new Set(produtos.map(p => p[campo]).filter(Boolean))];
const filtros = { corte: new Set(), marca: new Set() };
let categoria = 'Todos';
let faixa = 0;
let somenteFavoritos = false;
let produtoAberto;

function recuperar(chave) {
  try {
    return JSON.parse(localStorage.getItem(`kutz:${chave}`)) || [];
  } catch {
    return [];
  }
}

function salvar(chave, dados) {
  try {
    localStorage.setItem(`kutz:${chave}`, JSON.stringify([...dados]));
  } catch {
    // Em navegação restrita, a seleção continua disponível nesta aba.
  }
}

const favoritos = new Set(recuperar('favoritos'));
const sacola = new Map(recuperar('sacola').filter(([id]) => porId.has(id)));
const quantidade = produto => sacola.get(produto.id) || 0;

function preco(produto, unidades = 1) {
  const desconto = (produto.descontoPorPeca || 0) * (Math.min(3, unidades) - 1);
  return produto.preco - desconto;
}

function valorItem(produto, unidades = 1) {
  const peso = produto.unidade === 'kg' ? produto.peso : 1;
  return Math.round(preco(produto, unidades) * peso * unidades * 100) / 100;
}

function peso(produto) {
  if (!produto.peso) return '';
  const medida = produto.peso < 1
    ? `${Math.round(produto.peso * 1000)}&nbsp;g`
    : `${Number(produto.peso.toFixed(2)).toLocaleString('pt-BR')}&nbsp;kg`;
  return produto.unidade === 'kit' ? `Mín.&nbsp;${medida}` : `Aprox.&nbsp;${medida}`;
}

function prepararFiltros() {
  $('#categorias').innerHTML = categorias.map(([nome, desenho]) => {
    const total = produtos.filter(p => nome === 'Todos' || p.categoria === nome).length;
    return `<button data-categoria="${nome}">${icone(desenho)}${nome}<span>${total}</span></button>`;
  }).join('');
  const cortes = opcoes('corte');
  $('#cortes').innerHTML = cortes.map((corte, indice) =>
    `<label ${indice >= 6 ? 'hidden' : ''}><input type="checkbox" name="corte" value="${corte}">${corte}</label>`
  ).join('');
  $('#marcas').innerHTML = opcoes('marca').sort((a, b) => a.localeCompare(b, 'pt-BR')).map(marca =>
    `<label><input type="checkbox" name="marca" value="${marca}">${marca}</label>`
  ).join('');
  $('#precos').innerHTML = faixas.map(([texto], indice) =>
    `<label><input type="radio" name="faixa" value="${indice}">${texto}</label>`
  ).join('');
}

function sincronizarFiltros() {
  for (const botao of $('#categorias').children) {
    botao.setAttribute('aria-pressed', botao.dataset.categoria === categoria);
  }
  for (const campo of document.querySelectorAll('#filtros input')) {
    campo.checked = campo.name === 'faixa' ? Number(campo.value) === faixa : filtros[campo.name].has(campo.value);
  }
  const chips = [];
  function adicionar(campo, valor, texto = valor) {
    chips.push(`<button data-remover="${campo}" data-valor="${valor}" aria-label="Remover ${texto}">${texto}${icone('fechar')}</button>`);
  }
  for (const [campo, valores] of Object.entries(filtros)) {
    valores.forEach(valor => adicionar(campo, valor));
  }
  if (faixa) adicionar('faixa', faixa, faixas[faixa][0]);
  if (categoria !== 'Todos' && (somenteFavoritos || $('#termo').value)) adicionar('categoria', categoria);
  const ativos = filtros.corte.size + filtros.marca.size + Number(faixa > 0) + Number(categoria !== 'Todos');
  $('#ativos').textContent = ativos ? `(${ativos})` : '';
  $('.limpar').hidden = !ativos;
  $('#selecionados').innerHTML = chips.join('') + (ativos ? '<button class="link" data-limpar>Limpar filtros</button>' : '');
}

function resultados() {
  const termos = normalizar($('#termo').value.trim()).split(/\s+/);
  const lista = produtos.filter(p => {
    if (somenteFavoritos && !favoritos.has(p.id)) return false;
    if (categoria !== 'Todos' && p.categoria !== categoria) return false;
    if (filtros.corte.size && !filtros.corte.has(p.corte)) return false;
    if (filtros.marca.size && !filtros.marca.has(p.marca)) return false;
    if (!faixas[faixa][1](valorItem(p))) return false;
    const texto = normalizar([p.nome, p.marca, p.corte, p.categoria].join(' '));
    return termos.every(termo => texto.includes(termo));
  });
  switch ($('#ordem').value) {
    case 'menor': return lista.sort((a, b) => valorItem(a) - valorItem(b));
    case 'maior': return lista.sort((a, b) => valorItem(b) - valorItem(a));
    case 'nome': return lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    default: return lista;
  }
}

function foto(p, completa = false) {
  if (p.semFoto) return `<span class="sem-foto">${icone(categorias.find(([nome]) => nome === p.categoria)[1])}Sem foto</span>`;
  const pasta = p.capa && !completa ? 'vitrine' : 'produtos';
  return `<img src="assets/${pasta}/${p.id}.webp" alt="${p.nome} — ${p.marca}" loading="lazy">`;
}

function seletor(p) {
  const n = quantidade(p);
  const mais = `<button data-mais="${p.id}" aria-label="Adicionar ${p.nome} à sacola">${icone('mais')}</button>`;
  return n ? `<div class="contador">
    <button data-menos="${p.id}" aria-label="Diminuir quantidade de ${p.nome}">${icone('menos')}</button>
    <span>${n}</span>${mais}</div>` : mais;
}

function descricao(p) {
  return `<div class="marca">${p.marca}</div><h3>${p.nome}</h3>
    <div class="medida">${[p.categoria, peso(p)].filter(Boolean).join(' <span>·</span> ')}</div>`;
}

function etiqueta(p) {
  const porQuilo = p.unidade === 'kg';
  return `<div class="preco">
    <strong>${porQuilo ? '≈ ' : ''}${reais(valorItem(p))}</strong><span> / ${porQuilo ? 'peça' : p.unidade}</span>
    ${porQuilo ? `<small>${reais(p.preco)}/kg</small>` : ''}
  </div>`;
}

function cartao(p) {
  return `<article>
    <div class="foto">${foto(p)}</div>
    <div class="dados">
      ${descricao(p)}
      <button class="abrir" data-produto="${p.id}" aria-label="Ver ${p.nome}, ${p.marca}"></button>
      <button class="favoritar" aria-pressed="${favoritos.has(p.id)}" data-favorito="${p.id}" aria-label="Favoritar ${p.nome}">${icone('coracao')}</button>
      <div class="compra">${etiqueta(p)}<div data-quantidade="${p.id}">${seletor(p)}</div></div>
    </div>
  </article>`;
}

function renderizar() {
  sincronizarFiltros();
  const lista = resultados();
  let titulo = categoria === 'Todos' ? 'Todos os produtos' : categoria;
  if (somenteFavoritos) titulo = 'Favoritos';
  if ($('#termo').value.trim()) titulo = somenteFavoritos ? 'Busca nos favoritos' : 'Resultados da busca';
  $('#titulo').textContent = titulo;
  $('#quantidade').textContent = `${lista.length} ${lista.length === 1 ? 'item' : 'itens'}`;
  $('#aplicar').textContent = `Ver ${lista.length} ${lista.length === 1 ? 'produto' : 'produtos'}`;
  $('#favoritos').setAttribute('aria-pressed', somenteFavoritos);
  const vazio = somenteFavoritos && !favoritos.size;
  $('#produtos').innerHTML = lista.length ? lista.map(cartao).join('') :
    `<div class="vazio"><h3>${vazio ? 'Nenhum favorito ainda' : 'Nenhum produto encontrado'}</h3>
      <p>${vazio ? 'Use o coração para guardar os produtos que você gosta.' : 'Tente outro termo ou remova os filtros.'}</p>
      <button class="link" data-reiniciar>Ver todos os produtos</button></div>`;
}

function atualizarSacola() {
  const total = [...sacola.values()].reduce((soma, valor) => soma + valor, 0);
  $('#total-itens').textContent = total;
  $('[data-abrir="pedido"]').setAttribute('aria-label', `Sacola: ${total} ${total === 1 ? 'item' : 'itens'}`);
  if (!$('#pedido').open) return;
  if (!total) {
    $('#itens').innerHTML = '<div class="vazio"><h3>Sua sacola está vazia</h3><button class="link" data-fechar>Explorar o catálogo</button></div>';
    $('#resumo').hidden = true;
    return;
  }
  let subtotal = 0;
  const mensagem = ['Olá, Kutz! Gostaria de confirmar os seguintes itens:'];
  $('#itens').innerHTML = [...sacola].map(([id, n]) => {
    const p = porId.get(id);
    const valor = valorItem(p, n);
    subtotal += valor;
    mensagem.push(`${n} × ${p.nome} — ${p.marca}`);
    return `<div class="item">
      <div class="foto">${foto(p)}</div>
      <div>${descricao(p)}
        ${preco(p, n) < p.preco ? `<small>Preço por volume: ${reais(preco(p, n))}/kg</small>` : ''}
        <div class="linha">${seletor(p)}<strong>${reais(valor)}</strong></div>
      </div>
    </div>`;
  }).join('');
  mensagem.push(`Subtotal estimado: ${reais(subtotal)}`);
  $('#resumo').hidden = false;
  $('#resumo').innerHTML = `<div class="linha"><b>Subtotal estimado</b><strong>${reais(subtotal)}</strong></div>
    <p>O valor final depende do peso das peças e da entrega. Confirme os preços e o estoque com a Kutz.</p>
    <a class="primario" href="https://wa.me/5511992249523?text=${encodeURIComponent(mensagem.join('\n'))}" target="_blank" rel="noopener">Continuar no WhatsApp ${icone('seta')}</a>`;
}

function abrirProduto(p) {
  produtoAberto = p;
  $('#conteudo').innerHTML = `<div class="foto">${foto(p, true)}</div>
    <div class="corpo"><div class="marca">${p.marca}</div><h2 id="nome-produto">${p.nome}</h2>
    <p>${[p.categoria, peso(p)].filter(Boolean).join(' · ')}</p>
    ${p.unidade === 'kg' ? '<p>Preço estimado por peça. O valor final é calculado pelo peso real na separação.</p>' : ''}
    ${p.descontoPorPeca ? `<p>Na compra de 2 peças: ${reais(preco(p, 2))}/kg. A partir de 3: ${reais(preco(p, 3))}/kg.</p>` : ''}
    <div class="compra">${etiqueta(p)}<div data-quantidade="${p.id}">${seletor(p)}</div></div>
    <button class="primario" data-comprar></button></div>`;
  atualizarCompra();
  $('#detalhe').showModal();
}

function atualizarCompra() {
  $('[data-comprar]').textContent = quantidade(produtoAberto) ? 'Ver sacola' : 'Adicionar à sacola';
}

function alterarQuantidade(id, delta) {
  const n = quantidade(porId.get(id)) + delta;
  if (n > 0) sacola.set(id, n);
  else sacola.delete(id);
  salvar('sacola', sacola);
  for (const controle of document.querySelectorAll(`[data-quantidade="${id}"]`)) {
    controle.innerHTML = seletor(porId.get(id));
  }
  if ($('#detalhe').open) atualizarCompra();
  atualizarSacola();
  const escopo = $('dialog[open]') || $('#produtos');
  const acao = n && delta < 0 ? 'menos' : 'mais';
  escopo.querySelector(`[data-${acao}="${id}"]`)?.focus({ preventScroll: true });
}

function limparFiltros() {
  filtros.corte.clear();
  filtros.marca.clear();
  categoria = 'Todos';
  faixa = 0;
}

function mostrarInicio() {
  const barra = $('.barra');
  if (barra.getBoundingClientRect().top < $('header').offsetHeight) barra.scrollIntoView();
}

$('#termo').addEventListener('input', () => {
  renderizar();
  mostrarInicio();
});
$('#ordem').addEventListener('change', renderizar);
$('#filtros').addEventListener('change', ({ target }) => {
  const { name, value, checked } = target;
  if (name === 'faixa') faixa = Number(value);
  else if (checked) filtros[name].add(value);
  else filtros[name].delete(value);
  renderizar();
  if (!$('#gaveta').open) mostrarInicio();
});
$('#expandir').addEventListener('click', ({ currentTarget }) => {
  const expandido = currentTarget.getAttribute('aria-expanded') === 'true';
  for (const label of [...$('#cortes').children].slice(6)) {
    label.hidden = expandido && !label.firstElementChild.checked;
  }
  currentTarget.setAttribute('aria-expanded', !expandido);
  currentTarget.textContent = expandido ? 'Ver todos os cortes' : 'Ver menos';
});

document.addEventListener('click', event => {
  const botao = event.target.closest('button');
  if (!botao) return;
  const acao = botao.dataset;
  if ('fechar' in acao) {
    botao.closest('dialog').close();
    return;
  }
  if (acao.abrir) {
    $(`#${acao.abrir}`).showModal();
    if (acao.abrir === 'pedido') atualizarSacola();
    return;
  }
  if ('produto' in acao) return abrirProduto(porId.get(Number(acao.produto)));
  if ('mais' in acao) return alterarQuantidade(Number(acao.mais), 1);
  if ('menos' in acao) return alterarQuantidade(Number(acao.menos), -1);
  if ('comprar' in acao) {
    if (!quantidade(produtoAberto)) alterarQuantidade(produtoAberto.id, 1);
    $('#detalhe').close();
    $('#pedido').showModal();
    atualizarSacola();
    return;
  }
  if ('favorito' in acao) {
    const id = Number(acao.favorito);
    if (favoritos.has(id)) favoritos.delete(id);
    else favoritos.add(id);
    salvar('favoritos', favoritos);
    botao.setAttribute('aria-pressed', favoritos.has(id));
    if (somenteFavoritos) renderizar();
    return;
  }
  if (acao.modo) {
    $('#produtos').classList.toggle('lista', acao.modo === 'lista');
    document.querySelectorAll('[data-modo]').forEach(item => item.setAttribute('aria-pressed', item === botao));
    return;
  }
  if (botao.id === 'favoritos' || 'reiniciar' in acao) {
    somenteFavoritos = botao.id === 'favoritos' && !somenteFavoritos;
    $('#termo').value = '';
    limparFiltros();
  } else if ('limpar' in acao) {
    limparFiltros();
  } else if (acao.categoria) {
    categoria = acao.categoria;
  } else if (acao.remover) {
    if (acao.remover === 'categoria') categoria = 'Todos';
    else if (acao.remover === 'faixa') faixa = 0;
    else filtros[acao.remover].delete(acao.valor);
  } else return;
  renderizar();
  if (!$('#gaveta').open) mostrarInicio();
});

const mobile = matchMedia('(max-width: 900px)');
function posicionarFiltros() {
  if (!mobile.matches) $('#gaveta').close();
  $(mobile.matches ? '#gaveta .corpo' : '#lateral').append($('#filtros'));
}
mobile.addEventListener('change', posicionarFiltros);
$('#gaveta').addEventListener('close', mostrarInicio);
for (const dialogo of document.querySelectorAll('dialog')) {
  dialogo.addEventListener('click', evento => {
    if (evento.target !== dialogo) return;
    const caixa = dialogo.getBoundingClientRect();
    if (evento.clientX < caixa.left || evento.clientX > caixa.right || evento.clientY < caixa.top || evento.clientY > caixa.bottom) dialogo.close();
  });
}

prepararFiltros();
posicionarFiltros();
renderizar();
atualizarSacola();
