import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import './styles.css';

function Brand({ light = false }) {
  return (
    <a className={`brand ${light ? 'brand-light' : ''}`} href="#home" aria-label="RuiruRide home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none">
          <path d="M7 23.5 13.2 12l4.6 8 3.2-5.5L29 29" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="8" cy="27.5" r="3.5" fill="currentColor" />
          <circle cx="28" cy="27.5" r="3.5" fill="currentColor" />
          <path d="M13 27.5h11" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" />
        </svg>
      </span>
      <span className="brand-word">Ruiru<span>Ride</span></span>
    </a>
  );
}

function ArrowUpRight() {
  return <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M5 15 15 5M6 5h9v9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function RouteArtwork() {
  return (
    <div className="route-art" aria-label="Illustration of a ride route between Ruiru and Juja">
      <div className="art-topline"><span><i /> ON THE MOVE</span><span>01 — 02</span></div>
      <svg className="route-map" viewBox="0 0 520 360" role="img" aria-labelledby="map-title">
        <title id="map-title">A dotted route connecting Ruiru and Juja</title>
        <path className="road road-one" d="M-10 278c58-49 80-42 110-59s50-51 80-46 38 34 70 12 46-80 84-88 61 21 91-5 45-58 107-69" />
        <path className="road road-two" d="M-12 98c71 23 94 57 150 49s71-54 128-33 67 75 108 80 78-31 155-7" />
        <path className="road road-three" d="M34 354c30-52 59-99 92-117s62 2 101-17 49-56 86-53 78 40 107 25 43-47 80-55" />
        <path className="route-dash" d="M128 236c39-27 53-29 79-26s40 13 65-4 33-43 60-52 47-4 65-20" />
        <circle className="route-ring" cx="128" cy="236" r="20" />
        <circle className="route-start" cx="128" cy="236" r="7" />
        <circle className="route-ring destination-ring" cx="397" cy="134" r="20" />
        <circle className="route-end" cx="397" cy="134" r="7" />
        <g className="art-pin" transform="translate(241 153)">
          <rect x="0" y="0" width="42" height="42" rx="14" />
          <path d="m13 22 7 7 11-14" />
        </g>
      </svg>
      <div className="art-location location-start"><span>YOUR PICKUP</span><strong>Ruiru Town</strong></div>
      <div className="art-location location-end"><span>YOUR DROP-OFF</span><strong>Juja</strong></div>
      <div className="art-stamp"><span>R → J</span><small>GOOD THINGS<br />ARE CLOSE</small></div>
      <div className="art-bottomline"><span>RUIRU TO JUJA</span><span>MADE FOR THE EVERYDAY <b>↗</b></span></div>
    </div>
  );
}

function App() {
  const [screen, setScreen] = useState('home');
  const [authMode, setAuthMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState(null);
  const [sessionEmail, setSessionEmail] = useState('');
  const [fromPlace, setFromPlace] = useState('Ruiru Town');
  const [toPlace, setToPlace] = useState('Juja');
  const [estimate, setEstimate] = useState(null);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setSessionEmail(data.session?.user?.email ?? ''));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user?.email ?? '');
      if (session?.user) {
        setAuthMessage({ type: 'success', text: 'You’re signed in. Your next ride is just a few taps away.' });
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const openAuth = () => {
    setAuthMessage(null);
    setScreen('signin');
  };

  const getEstimate = (event) => {
    event.preventDefault();
    if (!fromPlace.trim() || !toPlace.trim()) {
      setEstimate({ error: 'Add both your pickup and destination to see an estimate.' });
      return;
    }
    if (!fromPlace.toLowerCase().includes('ruiru') || !toPlace.toLowerCase().includes('juja')) {
      setEstimate({ error: 'Our sample fare currently covers a Ruiru to Juja ride. Enter those stops to see it.' });
      return;
    }
    setEstimate({ amount: 350, from: fromPlace.trim(), to: toPlace.trim() });
  };

  const submitAuth = async (event) => {
    event.preventDefault();
    setAuthMessage(null);
    if (!isSupabaseConfigured || !supabase) {
      setAuthMessage({ type: 'error', text: 'Sign in is not connected yet. Add the Supabase values from .env.example to your local environment.' });
      return;
    }
    setAuthBusy(true);
    let result;
    try {
      result = authMode === 'signin'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo: window.location.origin },
          });
    } catch {
      setAuthMessage({ type: 'error', text: 'We couldn’t reach the sign-in service. Check your connection and try again.' });
      setAuthBusy(false);
      return;
    }
    setAuthBusy(false);

    if (result.error) {
      setAuthMessage({ type: 'error', text: result.error.message });
      return;
    }
    if (authMode === 'create' && !result.data.session) {
      setAuthMessage({ type: 'success', text: 'Account started. Check your inbox to confirm your email, then come back to sign in.' });
      return;
    }
    setAuthMessage({ type: 'success', text: 'You’re signed in. Welcome to RuiruRide.' });
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    setAuthMessage({ type: 'success', text: 'You’re signed out.' });
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <Brand />
        <div className="header-right">
          <span className="service-pill"><i /> RUIRU <b>↔</b> JUJA</span>
          {sessionEmail ? (
            <button className="account-link" type="button" onClick={signOut} title={`Sign out ${sessionEmail}`}>
              <span className="account-dot">{sessionEmail[0]?.toUpperCase()}</span><span className="account-label">Sign out</span>
            </button>
          ) : (
            <button className="signin-link" type="button" onClick={openAuth}>Sign in <ArrowUpRight /></button>
          )}
        </div>
      </header>

      <main className={`main-layout ${screen === 'signin' ? 'auth-layout' : ''}`}>
        {screen === 'home' ? (
          <>
            <section className="booking-panel" aria-labelledby="home-heading">
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEIGHBOURHOOD, YOUR RIDE</div>
              <h1 id="home-heading">Move easy.<br /><em>Go your way.</em></h1>
              <p className="hero-copy">Your boda, one tap away. From Ruiru to Juja, and everywhere in between.</p>

              <form className="ride-form" onSubmit={getEstimate}>
                <label className="place-field">
                  <span className="field-icon pickup-icon"><i /></span>
                  <span className="field-content"><span className="field-label">WHERE ARE YOU?</span><input aria-label="Where are you?" value={fromPlace} onChange={(event) => { setFromPlace(event.target.value); setEstimate(null); }} placeholder="e.g. Ruiru Town" /></span>
                  <span className="field-action" aria-hidden="true">⌖</span>
                </label>
                <div className="field-connector"><span /></div>
                <label className="place-field destination-field">
                  <span className="field-icon destination-icon"><i /></span>
                  <span className="field-content"><span className="field-label">WHERE ARE YOU GOING?</span><input aria-label="Where are you going?" value={toPlace} onChange={(event) => { setToPlace(event.target.value); setEstimate(null); }} placeholder="e.g. Juja" /></span>
                  <span className="field-action swap-icon" aria-hidden="true">↗</span>
                </label>
                <button className="find-button" type="submit"><span>Find Boda</span><span className="button-arrow">→</span></button>
              </form>

              {estimate && (
                <div className={`estimate-card ${estimate.error ? 'estimate-error' : ''}`} role="status" aria-live="polite">
                  {estimate.error ? <><span className="estimate-icon">!</span><span>{estimate.error}</span></> : <>
                    <span className="estimate-icon">✓</span>
                    <span className="estimate-route"><small>ESTIMATED FARE</small><strong>{estimate.from} <b>→</b> {estimate.to}</strong><em>Final fare confirmed with your rider</em></span>
                    <span className="estimate-price"><small>FROM</small><strong>KSh 350</strong></span>
                  </>}
                </div>
              )}

              <div className="trust-row"><span className="trust-icon">✳</span><span>Local riders. Fair fares. <strong>Good journeys.</strong></span></div>
            </section>
            <section className="art-panel"><RouteArtwork /><div className="ride-note"><span className="note-icon">✦</span><span><strong>Close by, right on time.</strong><small>Made for the Ruiru–Juja commute.</small></span><span className="note-arrow">↗</span></div></section>
            <footer className="page-footer"><span>© 2026 RUIRURIDE</span><span>BUILT FOR THE ROAD AHEAD <i>✳</i></span></footer>
          </>
        ) : (
          <section className="auth-card" aria-labelledby="auth-heading">
            <button type="button" className="back-link" onClick={() => { setScreen('home'); setAuthMessage(null); }}>← <span>Back to home</span></button>
            <div className="auth-icon"><Brand light /></div>
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR RIDE STARTS HERE</div>
            <h1 id="auth-heading">{authMode === 'signin' ? <>Good to have<br /><em>you back.</em></> : <>Join the<br /><em>neighbourhood.</em></>}</h1>
            <p className="auth-copy">{authMode === 'signin' ? 'Sign in to pick up where your journey left off.' : 'Create an account and make your next ride a little easier.'}</p>
            <form className="auth-form" onSubmit={submitAuth}>
              <label className="auth-field"><span>Email address</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
              <label className="auth-field"><span>Password</span><input type="password" autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} minLength={authMode === 'create' ? 8 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={authMode === 'signin' ? 'Your password' : 'At least 8 characters'} /></label>
              <button className="find-button auth-submit" type="submit" disabled={authBusy}><span>{authBusy ? 'One moment…' : authMode === 'signin' ? 'Sign In' : 'Create Account'}</span><span className="button-arrow">→</span></button>
            </form>
            {authMessage && <p className={`auth-message ${authMessage.type}`} role="status" aria-live="polite">{authMessage.text}</p>}
            <div className="auth-switch"><span>{authMode === 'signin' ? 'New to RuiruRide?' : 'Already have an account?'}</span><button type="button" onClick={() => { setAuthMode(authMode === 'signin' ? 'create' : 'signin'); setAuthMessage(null); }}>{authMode === 'signin' ? 'Create Account' : 'Sign In'}</button></div>
            <p className="auth-legal">By continuing, you agree to keep the ride kind and the road safe.</p>
          </section>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);

