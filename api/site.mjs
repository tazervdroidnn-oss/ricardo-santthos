// Entrega a pagina com o conteudo publicado no painel. Se o banco nao responder, usa a copia de reserva.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { montar, completar } from '../montar.mjs';

const ler = f => readFileSync(join(process.cwd(), f), 'utf8');
const modelo = ler('modelo.html'), padrao = JSON.parse(ler('conteudo.json'));
const BANCO = 'https://ramflmqefhcwofwjayyk.supabase.co/rest/v1/site_publicado?id=eq.1&select=dados';
const CHAVE = 'sb_publishable_CvTxfbjPS9DGS9LyyEh7VQ_tJNp9VRq'; // chave publica: so le o que ja esta publicado

export default async function (req, res) {
  let html, cache = 'public, max-age=0, s-maxage=20, stale-while-revalidate=604800';
  try {
    const r = await fetch(BANCO, { headers: { apikey: CHAVE }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) throw new Error('banco ' + r.status);
    const [linha] = await r.json();
    html = montar(modelo, completar(padrao, linha?.dados));
  } catch (e) {
    console.error(String(e));
    html = montar(modelo, padrao);
    cache = 'no-store';
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.statusCode = 200;
  res.end(html);
}
