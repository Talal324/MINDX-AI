import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = process.cwd();
test('Next app entry and API route exist',()=>{
  assert.ok(existsSync(join(root,'app/page.tsx')));
  assert.ok(existsSync(join(root,'app/api/game/turn/route.ts')));
});
test('all four MVP game modes are represented',()=>{
  const games=readFileSync(join(root,'lib/games.ts'),'utf8');
  for(const id of ['detective','escape','quiz','survival']) assert.ok(games.includes(`'${id}'`));
});
test('provider fallback order is Groq, OpenRouter, OpenAI',()=>{
  const ai=readFileSync(join(root,'lib/ai.ts'),'utf8');
  const order=['GROQ_API_KEY','OPENROUTER_API_KEY','OPENAI_API_KEY'].map(k=>ai.indexOf(k));
  assert.ok(order.every(n=>n>=0));
  assert.deepEqual([...order].sort((a,b)=>a-b),order);
});
test('API validates user input and caps conversation size',()=>{
  const route=readFileSync(join(root,'app/api/game/turn/route.ts'),'utf8');
  assert.ok(route.includes('.max(24)'));
  assert.ok(route.includes('.max(3000)'));
  assert.ok(route.includes('safeParse'));
});

test('global stylesheet imported by the root layout is present',()=>{
  assert.ok(existsSync(join(root,'app/globals.css')));
  const layout=readFileSync(join(root,'app/layout.tsx'),'utf8');
  assert.ok(layout.includes("./globals.css"));
});

test('auth, leaderboard and Stripe server routes are present',()=>{
  for(const file of ['app/auth/callback/route.ts','app/api/leaderboard/route.ts','app/api/stripe/checkout/route.ts','app/api/stripe/webhook/route.ts','app/api/game/start/route.ts','app/api/game/complete/route.ts','app/api/progress/route.ts']) assert.ok(existsSync(join(root,file)), `${file} missing`);
});
test('server-only billing secrets are not exposed as public env vars',()=>{
  const files=['app/api/stripe/checkout/route.ts','app/api/stripe/webhook/route.ts'].map(f=>readFileSync(join(root,f),'utf8')).join('\n');
  assert.ok(files.includes('STRIPE_SECRET_KEY'));
  assert.ok(files.includes('STRIPE_WEBHOOK_SECRET'));
  const pkg=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
  assert.ok(pkg.dependencies['@supabase/ssr']);
  assert.ok(pkg.dependencies['@supabase/supabase-js']);
  assert.ok(pkg.dependencies.stripe);
  assert.ok(!files.includes('NEXT_PUBLIC_STRIPE_SECRET_KEY'));
});
test('cloud XP completion is session-based and protected against duplicate claims',()=>{
  const schema=readFileSync(join(root,'supabase/schema.sql'),'utf8');
  assert.ok(schema.includes('Session already completed'));
  assert.ok(schema.includes("interval '30 seconds'"));
  assert.ok(schema.includes('grant execute on function public.complete_game_session(uuid) to authenticated'));
});
