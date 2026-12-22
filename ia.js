// Portal Engefoto · IA (assistente e geração de ata) via API da Anthropic.
// A chave fica na variável de ambiente ANTHROPIC_API_KEY do Vercel, nunca no site.
export const config = { maxDuration: 120 };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({ error: 'IA ainda não configurada (falta ANTHROPIC_API_KEY no Vercel).' });
  const { messages, json } = req.body || {};
  const ok = Array.isArray(messages) && messages.length > 0 && messages.length <= 40 &&
    messages.every(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string');
  if (!ok || JSON.stringify(messages).length > 600000) return res.status(400).json({ error: 'Entrada inválida' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: json ? 8000 : 2000, messages })
    });
    const d = await r.json();
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: (d.error && d.error.message) || 'Erro na IA' });
    return res.status(200).json({ text: (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('') });
  } catch (e) {
    return res.status(502).json({ error: 'Não foi possível falar com a IA' });
  }
}
