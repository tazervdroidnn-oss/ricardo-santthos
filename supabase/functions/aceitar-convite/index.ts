// Troca um convite de uso unico por um acesso ao painel. Quem prova a permissao e o codigo do convite.
const URL_BASE = Deno.env.get('SUPABASE_URL')!;
const CHAVE = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!)['default'];
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const sai = (status: number, corpo: unknown) => Response.json(corpo, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } });

async function api(caminho: string, method: string, corpo?: unknown, prefer = 'return=representation') {
  const r = await fetch(URL_BASE + caminho, {
    method,
    headers: { apikey: CHAVE, 'Content-Type': 'application/json', Prefer: prefer },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${caminho.split('?')[0]} ${r.status}`);
  return t ? JSON.parse(t) : null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return sai(405, { erro: 'metodo' });
  let codigo: unknown, senha: unknown;
  try { ({ codigo, senha } = await req.json()); } catch { return sai(400, { erro: 'pedido' }); }
  if (typeof codigo !== 'string' || !/^[A-Za-z0-9_-]{40,64}$/.test(codigo)) return sai(400, { erro: 'convite' });
  if (typeof senha !== 'string' || senha.length < 10 || new TextEncoder().encode(senha).length > 72) return sai(400, { erro: 'senha' });

  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codigo));
  const hash = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const agora = new Date().toISOString();
  let convite: { id: string; email: string } | undefined;
  try {
    [convite] = await api(`/rest/v1/convites?token_hash=eq.${hash}&usado_em=is.null&expira_em=gt.${agora}&select=id,email`, 'PATCH', { usado_em: agora });
    if (!convite) return sai(400, { erro: 'convite' });
    let id = await api('/rest/v1/rpc/convite_usuario', 'POST', { p_email: convite.email });
    if (id) {
      await api(`/auth/v1/admin/users/${id}`, 'PUT', { password: senha, email_confirm: true });
      await api('/rest/v1/rpc/convite_encerrar_sessoes', 'POST', { p_user: id });
    } else {
      id = (await api('/auth/v1/admin/users', 'POST', { email: convite.email, password: senha, email_confirm: true })).id;
    }
    await api('/rest/v1/administradores?on_conflict=user_id', 'POST', { user_id: id, email: convite.email }, 'resolution=merge-duplicates');
    return sai(200, { email: convite.email });
  } catch (e) {
    console.error(String(e));
    if (convite) await api(`/rest/v1/convites?id=eq.${convite.id}`, 'PATCH', { usado_em: null }).catch(() => {});
    return sai(500, { erro: 'servidor' });
  }
});

