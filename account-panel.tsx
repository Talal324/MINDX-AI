'use client';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

type UserSummary = { email?: string } | null;
export default function AccountPanel() {
  const [user, setUser] = useState<UserSummary>(null);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getUser().then(({ data }) => { if (alive) setUser(data.user ? { email: data.user.email } : null); }).catch(() => { if (alive) setUser(null); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ? { email: session.user.email } : null));
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [supabase]);
  async function signIn(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !email.trim()) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/auth/callback` } });
      setMessage(error ? error.message : 'Magic sign-in link sent. Check your email inbox.');
    } catch { setMessage('Could not contact the sign-in service. Please try again.'); }
    finally { setBusy(false); }
  }
  async function signOut() {
    if (!supabase) return;
    try { const { error } = await supabase.auth.signOut(); if (error) throw error; setUser(null); setMessage('Signed out.'); } catch { setMessage('Sign out failed. Please retry.'); }
  }
  if (!supabase) return <span className="account-status" title="Set Supabase environment variables to enable accounts">Guest mode</span>;
  if (user) return <div className="account-control"><span className="account-status">{user.email}</span><button className="account-button" onClick={signOut}>Sign out</button></div>;
  return <details className="account-menu"><summary className="account-button">Sign in</summary><form className="account-popover" onSubmit={signIn}><b>Welcome to MINDX</b><p>Sign in with a secure email link.</p><input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/><button disabled={busy}>{busy ? 'Sending…' : 'Send sign-in link'}</button>{message && <small>{message}</small>}</form></details>;
}
