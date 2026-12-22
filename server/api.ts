import type { IncomingMessage, ServerResponse } from 'node:http';

async function encaminharPedido(req: IncomingMessage, res: ServerResponse) {
  const origem = req.headers.origin;
  if (!origem || !['http', 'https'].some(protocolo => origem === `${protocolo}://${req.headers.host}`)
      || req.headers['content-type'] !== 'application/json') {
    return res.writeHead(403).end(JSON.stringify({ erro: 'Origem ou formato inválido.' }));
  }
  const partes: Buffer[] = [];
  let tamanho = 0;
  for await (const parte of req) {
    tamanho += parte.length;
    if (tamanho > 65536) return res.writeHead(413).end(JSON.stringify({ erro: 'Pedido muito grande.' }));
    partes.push(parte);
  }
  const resposta = await fetch('https://catalogo.kutz.com.br/api/catalogo/pedido', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: Buffer.concat(partes),
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  const dados = await resposta.json();
  res.writeHead(resposta.status).end(JSON.stringify(dados));
}

export async function api(req: IncomingMessage, res: ServerResponse, next: () => void) {
  if (req.method !== 'POST' || req.url !== '/api/catalogo/pedido') return next();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  try {
    await encaminharPedido(req, res);
  } catch {
    res.writeHead(502).end(JSON.stringify({ erro: 'Registro não confirmado. Consulte a Kutz antes de tentar novamente.' }));
  }
}
