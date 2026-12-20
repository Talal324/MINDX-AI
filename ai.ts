export type ChatMessage = { role: 'user' | 'assistant'; content: string };
type Provider = { name: string; key?: string; model: string; base: string };
function providers(): Provider[] {
  const list: Provider[] = [];
  if (process.env.GROQ_API_KEY) list.push({ name:'Groq', key:process.env.GROQ_API_KEY, model:process.env.GROQ_MODEL || 'llama-3.3-70b-versatile', base:'https://api.groq.com/openai/v1/chat/completions' });
  if (process.env.OPENROUTER_API_KEY) list.push({ name:'OpenRouter', key:process.env.OPENROUTER_API_KEY, model:process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free', base:'https://openrouter.ai/api/v1/chat/completions' });
  if (process.env.OPENAI_API_KEY) list.push({ name:'OpenAI', key:process.env.OPENAI_API_KEY, model:process.env.OPENAI_MODEL || 'gpt-4.1-mini', base:'https://api.openai.com/v1/chat/completions' });
  return list;
}
export async function generateReply(system: string, history: ChatMessage[]) {
  const available = providers();
  let lastError = 'No AI provider configured';
  for (const provider of available) {
    try {
      const response = await fetch(provider.base, {
        method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${provider.key}`, ...(provider.name === 'OpenRouter' ? { 'HTTP-Referer':process.env.APP_URL || 'http://localhost:3000', 'X-Title':process.env.APP_NAME || 'MINDX' } : {}) },
        body:JSON.stringify({ model:provider.model, temperature:0.75, max_tokens:700, messages:[{role:'system',content:system}, ...history] }), signal:AbortSignal.timeout(25000)
      });
      if (!response.ok) { lastError = `${provider.name} returned ${response.status}`; continue; }
      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content === 'string' && content.trim()) return { reply:content.trim(), provider:provider.name, demo:false };
      lastError = `${provider.name} returned an empty response`;
    } catch (error) { lastError = error instanceof Error ? error.message : 'Provider request failed'; }
  }
  return { reply: demoReply(history), provider:'Demo Game Engine', demo:true, warning:lastError };
}
function demoReply(history: ChatMessage[]) {
  const count = history.filter(m => m.role === 'user').length;
  const latest = history.filter(m => m.role === 'user').at(-1)?.content.toLowerCase() || '';
  if (/hint|help|clue/.test(latest)) return 'Hint: Focus on the details that can be independently verified. Which piece of evidence has a timestamp, and what does it actually prove? Remember: suspicion is not proof.';
  if (/reveal|solution|answer/.test(latest)) return 'Demo mode: You have reached the solution checkpoint. In a full AI session, the Game Master would now compare each clue and explain the verified solution. Add an AI provider key to enable fully generated story resolutions.';
  const replies = [
    'Interesting move. A new detail has emerged: the timeline has a gap of several minutes. That gap matters, but it does not identify who caused it. What would you check next?',
    'The evidence is not as straightforward as it first appeared. A record can show that an account or object was used without proving who physically used it. What alternative explanation should we test?',
    'You found a useful lead. Before making a final decision, compare this clue with at least one independent source. Would you investigate the timeline, the access record, or the witness statement?',
    'A witness has provided an additional detail, but it has not yet been corroborated. Keep your theory flexible. What evidence would confirm or disprove it?'
  ];
  return replies[(count - 1) % replies.length];
}
