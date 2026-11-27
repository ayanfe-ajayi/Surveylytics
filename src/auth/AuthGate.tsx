import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { BarChart3, CheckCircle2, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Mode = 'signin' | 'signup' | 'forgot' | 'reset';
const paths: Record<Mode, string> = { signin: '/sign-in', signup: '/create-account', forgot: '/forgot-password', reset: '/reset-password' };
function route(): Mode { return (Object.keys(paths) as Mode[]).find(m => paths[m] === window.location.pathname) || 'signin'; }
const AccountContext = createContext<User | null>(null);
export function useAccount() {
 const user = useContext(AccountContext);
 if (!user) throw new Error('An account is required.');
 return user;
}
function errorText(error: unknown) { return error instanceof Error ? error.message : 'Something went wrong. Please try again.'; }

export default function AuthGate({ children }: { children: ReactNode }) {
 const [user, setUser] = useState<User | null>(null);
 const [loading, setLoading] = useState(Boolean(supabase));
 const [mode, setMode] = useState<Mode>(route);
 const [error, setError] = useState('');
 const [notice, setNotice] = useState('');
 const [busy, setBusy] = useState(false);
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [confirm, setConfirm] = useState('');
 const [name, setName] = useState('');
 const [show, setShow] = useState(false);
 function navigate(next: Mode) {
  history.pushState(null, '', paths[next]);
  setMode(next); setError(''); setNotice(''); setPassword(''); setConfirm(''); setShow(false);
 }
 useEffect(() => {
  const onPop = () => { setMode(route()); setError(''); setNotice(''); setPassword(''); setConfirm(''); };
  window.addEventListener('popstate', onPop);
  if (!supabase) return () => window.removeEventListener('popstate', onPop);
  let alive = true;
  let receivedEvent = false;
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
   if (!alive) return;
   receivedEvent = true;
   if (event === 'PASSWORD_RECOVERY') { history.replaceState(null, '', paths.reset); setMode('reset'); }
   setUser(session?.user ?? null); setLoading(false);
  });
  supabase.auth.getSession().then(({ data, error: sessionError }) => {
   if (!alive) return;
   if (sessionError) setError(sessionError.message);
   if (!receivedEvent) setUser(data.session?.user ?? null);
   setLoading(false);
  }).catch(e => { if (alive) { setError(errorText(e)); setLoading(false); } });
  return () => { alive = false; subscription.unsubscribe(); window.removeEventListener('popstate', onPop); };
 }, []);
 useEffect(() => {
  if (user && mode !== 'reset' && Object.values(paths).includes(window.location.pathname)) history.replaceState(null, '', '/');
 }, [user, mode]);
 async function submit(event: FormEvent) {
  event.preventDefault();
  if (!supabase || busy) return;
  setError(''); setNotice('');
  if ((mode === 'signup' || mode === 'reset') && password !== confirm) { setError('Passwords do not match.'); return; }
  setBusy(true);
  try {
   if (mode === 'signin') {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
   } else if (mode === 'signup') {
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/sign-in` } });
    if (error) throw error;
    setPassword(''); setConfirm('');
    if (!data.session) setNotice('Check your email to confirm your account, then sign in.');
   } else if (mode === 'forgot') {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw error;
    setNotice('If an account uses this email, a password reset link will arrive shortly.');
   } else {
    if (!user) throw new Error('This reset link has expired. Request a new one.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    setPassword(''); setConfirm(''); setMode('signin'); history.replaceState(null, '', '/');
   }
  } catch (e) { setError(errorText(e)); }
  finally { setBusy(false); }
 }
 if (loading) return <div className="auth-loading" role="status"><LoaderCircle className="spin" size={24}/>Loading your account…</div>;
 if (user && mode !== 'reset') return <AccountContext.Provider value={user}><div key={user.id}>{children}</div></AccountContext.Provider>;
 const titles = { signin: 'Sign in', signup: 'Create an account', forgot: 'Forgot your password?', reset: 'Set a new password' };
 const subtitles = { signin: 'Welcome back. Your analyses are waiting.', signup: 'A workspace for your survey data.', forgot: 'We’ll email you a link to reset it.', reset: 'Choose a new password for your account.' };
 const expired = mode === 'reset' && !user;
 return <div className="auth-layout">
  <aside className="auth-aside"><a href="/sign-in" className="auth-brand"><BarChart3 size={28}/>Surveylytics</a><div className="auth-intro"><span>YOUR RESEARCH WORKSPACE</span><h1>Make sense<br/>of your survey data.</h1><p>Import responses. Explore the results.<br/>Keep your work in one place.</p></div><small>Oladaye Daniel oluwatomisin · 22110591155</small></aside>
  <main className="auth-main"><div className="auth-form-wrap"><div className="auth-mobile-brand"><BarChart3 size={22}/>Surveylytics</div><h1>{titles[mode]}</h1><p className="auth-subtitle">{subtitles[mode]}</p>
   {!supabase && <p className="notice">Account access isn’t available yet. Please try again later.</p>}
   {error && <p className="error" role="alert">{error}</p>}
   {notice && <p className="auth-notice" role="status"><CheckCircle2 size={19}/>{notice}</p>}
   {expired ? <><p className="notice">This reset link has expired or is invalid.</p><button className="primary" onClick={() => navigate('forgot')}>Request a new link</button></> : <form onSubmit={submit}>
    <fieldset disabled={busy || !supabase}>
     {mode === 'signup' && <label>Full name<input autoComplete="name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="Your name"/></label>}
     {mode !== 'reset' && <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>}
     {mode !== 'forgot' && <label>Password<div className="password-input"><input type={show ? 'text' : 'password'} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={mode === 'signin' ? undefined : 8} required value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'signin' ? 'Your password' : 'At least 8 characters'}/><button type="button" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>{show ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>}
     {(mode === 'signup' || mode === 'reset') && <label>Confirm password<input type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Re-enter your password"/></label>}
     {mode === 'signin' && <div className="auth-forgot"><button type="button" className="text-link" onClick={() => navigate('forgot')}>Forgot password?</button></div>}
     <button className="primary auth-submit" type="submit">{busy && <LoaderCircle className="spin" size={17}/>}{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Save new password'}</button>
    </fieldset>
   </form>}
   <div className="auth-switch">{mode === 'signin' ? <>New to Surveylytics? <button className="text-link" disabled={busy} onClick={() => navigate('signup')}>Create an account</button></> : <button className="text-link" disabled={busy} onClick={() => navigate('signin')}>Back to sign in</button>}</div>
  </div></main>
 </div>;
}
