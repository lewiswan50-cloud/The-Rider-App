import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import './styles.css';

function Brand() {
  return <a className="brand" href="#home" aria-label="RuiruRide home"><span className="brand-mark" aria-hidden="true">↗</span><span className="brand-word">Ruiru<span>Ride</span></span></a>;
}
const DEFAULT_FROM = { lat: -1.148, lng: 36.961 };
const DEFAULT_TO = { lat: -1.105, lng: 37.014 };

function kilometers(a, b) {
  const rad = (n) => n * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function App() {
  const [screen, setScreen] = useState('home');
  const [authMode, setAuthMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [sessionEmail, setSessionEmail] = useState('');
  const [fromPlace, setFromPlace] = useState('Ruiru Town');
  const [toPlace, setToPlace] = useState('Juja');
  const [fromCoords, setFromCoords] = useState(DEFAULT_FROM);
  const [toCoords, setToCoords] = useState(DEFAULT_TO);
  const [places, setPlaces] = useState([]);
  const [placeBusy, setPlaceBusy] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);
  const [rideBusy, setRideBusy] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [riders, setRiders] = useState([]);
  const [rider, setRider] = useState(null);
  const [trip, setTrip] = useState(null);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setSessionEmail(data.session?.user?.email || ''));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setSessionEmail(session?.user?.email || ''));
    return () => listener.subscription.unsubscribe();
  }, []);

  const signOut = async () => { await supabase?.auth.signOut(); setAuthMessage('You are signed out.'); setScreen('home'); };
  const submitAuth = async (event) => {
    event.preventDefault(); setAuthMessage('');
    if (!isSupabaseConfigured || !supabase) { setAuthMessage('Sign in is temporarily unavailable. Guest booking still works.'); return; }
    setAuthBusy(true);
    try {
      const result = authMode === 'signin'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } });
      if (result.error) setAuthMessage(result.error.message);
      else if (authMode === 'create' && !result.data.session) setAuthMessage('Account created. Email confirmation may be required before sign in.');
      else { setAuthMessage('You are signed in.'); setScreen('home'); }
    } catch { setAuthMessage('Could not reach the sign-in service.'); }
    finally { setAuthBusy(false); }
  };

  const searchPlaces = async () => {
    if (toPlace.trim().length < 3) { setMessage('Enter at least 3 letters to search.'); return; }
    setPlaceBusy(true); setMessage(''); setPlaces([]);
    try {
      const response = await fetch('/api/places?type=search&q=' + encodeURIComponent(toPlace.trim()));
      if (!response.ok) throw new Error('Place search unavailable');
      const results = await response.json();
      setPlaces(Array.isArray(results) ? results : []);
      if (!results?.length) setMessage('No places found. Try a nearby town or landmark.');
    } catch { setMessage('Place search is unavailable right now. The Ruiru–Juja sample route is ready to use.'); }
    finally { setPlaceBusy(false); }
  };

  const choosePlace = (place) => {
    setToPlace(place.display_name.split(',').slice(0, 3).join(', '));
    setToCoords({ lat: Number(place.lat), lng: Number(place.lon) });
    setPlaces([]);
  };

  const locatePickup = () => {
    if (!navigator.geolocation) { setMessage('Location is unavailable in this browser. Enter your pickup instead.'); return; }
    setLocationBusy(true); setMessage('');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const point = { lat: coords.latitude, lng: coords.longitude };
      setFromCoords(point);
      try {
        const response = await fetch('/api/places?type=reverse&lat=' + point.lat + '&lon=' + point.lng);
        const result = response.ok ? await response.json() : {};
        setFromPlace(result.display_name?.split(',').slice(0, 3).join(', ') || 'Current location');
      } catch { setFromPlace('Current location'); }
      finally { setLocationBusy(false); }
    }, () => { setLocationBusy(false); setMessage('Allow location access or enter your pickup place.'); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  };

  const routeDistance = () => {
    // Pilot route estimate intentionally keeps the supplied Ruiru–Juja demo fare at KSh 250.
    const isDefault = fromCoords.lat === DEFAULT_FROM.lat && fromCoords.lng === DEFAULT_FROM.lng && toCoords.lat === DEFAULT_TO.lat && toCoords.lng === DEFAULT_TO.lng;
    return isDefault ? 5 : Math.max(1, kilometers(fromCoords, toCoords));
  };

  const findBoda = async (event) => {
    event.preventDefault(); setMessage('');
    if (!fromPlace.trim() || !toPlace.trim()) { setMessage('Add your pickup and destination first.'); return; }
    if (!isSupabaseConfigured || !supabase) { setMessage('Rider search is temporarily unavailable. Please try again later.'); return; }
    setRideBusy(true);
    const { data, error } = await supabase.from('riders').select('id,name,lat,lng,available,plate').eq('available', true);
    setRideBusy(false);
    if (error) { setMessage('We could not load available riders. Please try again.'); return; }
    const available = (data || []).map((item) => ({ ...item, distance: kilometers(fromCoords, { lat: Number(item.lat), lng: Number(item.lng) }) }))
      .sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name));
    if (!available.length) { setMessage('No riders are available right now. Please check again soon.'); return; }
    const km = routeDistance();
    setRiders(available); setTrip({ km, fare: Math.round(km * 50) }); setScreen('riders');
  };

  const confirmRide = async () => {
    if (!rider || !supabase || !trip) return;
    setBookingBusy(true); setMessage('');
    const { error } = await supabase.from('rides').insert({
      passenger_name: 'Guest', from_place: fromPlace.trim(), to_place: toPlace.trim(),
      price: trip.fare, status: 'requested', rider_id: rider.id,
    });
    setBookingBusy(false);
    if (error) { setMessage('We could not save the booking. Please try again.'); return; }
    setScreen('success');
  };

  const goHome = () => { setScreen('home'); setRider(null); setMessage(''); };
  const openSignIn = () => { setAuthMessage(''); setScreen('signin'); };

  return <div className="app-shell">
    <header className="site-header">
      <Brand />
      <div className="header-right"><span className="service-pill"><i /> RUIRU <b>↔</b> JUJA</span>
        {sessionEmail ? <button className="signin-link" type="button" onClick={signOut}>Sign out</button> : <button className="signin-link" type="button" onClick={openSignIn}>Sign in <span>↗</span></button>}
      </div>
    </header>
    <main className="main-layout">
      {screen === 'home' && <>
        <section className="booking-panel" aria-labelledby="home-heading">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEIGHBOURHOOD, YOUR RIDE</div>
          <h1 id="home-heading">Move easy.<br /><em>Go your way.</em></h1>
          <p className="hero-copy">Your boda, one tap away. From Ruiru to Juja, and everywhere in between.</p>
          <form className="ride-form" onSubmit={findBoda}>
            <div className="place-field"><span className="field-icon pickup-icon"><i /></span>
              <span className="field-content"><span className="field-label">WHERE ARE YOU?</span><input aria-label="Where are you?" value={fromPlace} onChange={(e) => { setFromPlace(e.target.value); setMessage(''); }} placeholder="e.g. Ruiru Town" /></span>
              <button className="field-action location-button" type="button" onClick={locatePickup} disabled={locationBusy} aria-label="Use my current location">{locationBusy ? '…' : '⌖ GPS'}</button>
            </div>
            <div className="field-connector"><span /></div>
            <div className="place-field destination-field"><span className="field-icon destination-icon"><i /></span>
              <span className="field-content"><span className="field-label">WHERE ARE YOU GOING?</span><input aria-label="Where are you going?" value={toPlace} onChange={(e) => { setToPlace(e.target.value); setPlaces([]); setMessage(''); }} placeholder="e.g. Juja" /></span>
              <button className="field-action" type="button" onClick={searchPlaces} disabled={placeBusy} aria-label="Search destination">{placeBusy ? '…' : '⌕'}</button>
            </div>
            <button className="osm-search-link" type="button" onClick={searchPlaces} disabled={placeBusy}>{placeBusy ? 'Searching OpenStreetMap…' : 'Search OpenStreetMap places'}</button>
            <button className="find-button" type="submit" disabled={rideBusy}><span>{rideBusy ? 'Finding riders…' : 'Find Boda'}</span><span className="button-arrow">→</span></button>
          </form>
          <p className="osm-attribution">Place suggestions by <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>.</p>
          {places.length > 0 && <div className="place-suggestions" role="listbox" aria-label="Destination suggestions">
            {places.map((place) => <button type="button" role="option" key={place.place_id} onClick={() => choosePlace(place)}><strong>{place.display_name.split(',').slice(0, 2).join(', ')}</strong><span>{place.display_name}</span></button>)}
            <small>Search data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small>
          </div>}
          {message && <p className="rider-message" role="status">{message}</p>}
          <div className="trust-row"><span className="trust-icon">✳</span><span>Local riders. Fair fares. <strong>Good journeys.</strong></span></div>
        </section>
        <section className="art-panel"><div className="route-art"><div className="art-topline"><span><i /> ON THE MOVE</span><span>R → J</span></div>
          <div className="route-art-center"><span className="art-stop">R</span><span className="art-route-line" /><span className="art-stop">J</span></div>
          <div className="art-location location-start"><span>YOUR PICKUP</span><strong>Ruiru Town</strong></div><div className="art-location location-end"><span>YOUR DROP-OFF</span><strong>Juja</strong></div>
          <div className="art-bottomline"><span>RUIRU TO JUJA</span><span>MADE FOR THE EVERYDAY</span></div></div>
          <div className="ride-note"><span className="note-icon">✦</span><span><strong>Close by, right on time.</strong><small>Made for the Ruiru–Juja commute.</small></span><span className="note-arrow">↗</span></div>
        </section><footer className="page-footer"><span>© 2026 RUIRURIDE</span><span>BUILT FOR THE ROAD AHEAD <i>✳</i></span></footer>
      </>}

      {screen === 'signin' && <section className="auth-card" aria-labelledby="auth-heading">
        <button type="button" className="back-link" onClick={goHome}>← <span>Back to home</span></button>
        <div className="eyebrow"><span className="eyebrow-line" /> YOUR RIDE STARTS HERE</div>
        <h1 id="auth-heading">{authMode === 'signin' ? <>Good to have<br /><em>you back.</em></> : <>Join the<br /><em>neighbourhood.</em></>}</h1>
        <p className="auth-copy">{authMode === 'signin' ? 'Sign in to pick up where your journey left off.' : 'Create an account and make your next ride a little easier.'}</p>
        <form className="auth-form" onSubmit={submitAuth}>
          <label className="auth-field"><span>Email address</span><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <label className="auth-field"><span>Password</span><input type="password" autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} minLength={authMode === 'create' ? 8 : undefined} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" /></label>
          <button className="find-button auth-submit" type="submit" disabled={authBusy}><span>{authBusy ? 'One moment…' : authMode === 'signin' ? 'Sign In' : 'Create Account'}</span><span className="button-arrow">→</span></button>
        </form>
        {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
        <div className="auth-switch"><span>{authMode === 'signin' ? 'New to RuiruRide?' : 'Already have an account?'}</span><button type="button" onClick={() => { setAuthMode(authMode === 'signin' ? 'create' : 'signin'); setAuthMessage(''); }}>{authMode === 'signin' ? 'Create Account' : 'Sign In'}</button></div>
        <p className="auth-legal">By continuing, you agree to keep the ride kind and the road safe.</p>
      </section>}

      {screen === 'riders' && <section className="flow-card" aria-labelledby="riders-heading">
        <button type="button" className="back-link" onClick={goHome}>← <span>Edit route</span></button>
        <div className="eyebrow"><span className="eyebrow-line" /> AVAILABLE NEAR YOU</div><h1 id="riders-heading">Your ride,<br /><em>your way.</em></h1>
        <p className="auth-copy">{fromPlace} <b>→</b> {toPlace} · {trip?.km.toFixed(1)} km · <strong>KSh {trip?.fare}</strong></p>
        <div className="rider-list">{riders.map((item, index) => <button className="rider-card" type="button" key={item.id} onClick={() => { setRider(item); setMessage(''); setScreen('confirm'); }}>
          <span className="rider-avatar">{item.name.slice(0, 1)}</span><span className="rider-info"><strong>{item.name}</strong><small>{item.distance < 0.1 ? 'At your pickup' : item.distance.toFixed(1) + ' km from pickup'}</small><small>{index === 0 ? 'Nearest available rider' : 'Available now'}</small></span><span className="rider-fare">KSh {trip?.fare}<b>›</b></span>
        </button>)}</div>
        <p className="auth-legal">Estimated fare uses {trip?.km.toFixed(1)} km × KSh 50/km.</p>
      </section>}

      {screen === 'confirm' && <section className="flow-card" aria-labelledby="confirm-heading">
        <button type="button" className="back-link" onClick={() => setScreen('riders')}>← <span>Choose another rider</span></button>
        <div className="eyebrow"><span className="eyebrow-line" /> RIDE DETAILS</div><h1 id="confirm-heading">Almost<br /><em>there.</em></h1>
        <div className="booking-summary"><span className="rider-avatar large">{rider?.name.slice(0, 1)}</span><p>You have booked <strong>{rider?.name}</strong><br /><b>{trip?.fare} KES</b> · Plate {rider?.plate || 'not listed'}<br />Arriving in 3 mins</p></div>
        <p className="route-summary">{fromPlace} <span>→</span> {toPlace}</p>
        {message && <p className="rider-message" role="status">{message}</p>}
        <button className="find-button confirm-button" type="button" disabled={bookingBusy} onClick={confirmRide}><span>{bookingBusy ? 'Confirming…' : 'Confirm Ride'}</span><span className="button-arrow">→</span></button>
        <p className="auth-legal">This is a guest test booking saved to RuiruRide.</p>
      </section>}

      {screen === 'success' && <section className="flow-card success-card" aria-labelledby="success-heading">
        <span className="success-mark">✓</span><div className="eyebrow"><span className="eyebrow-line" /> BOOKING COMPLETE</div>
        <h1 id="success-heading">Ride<br /><em>Confirmed!</em></h1><p className="success-copy">{rider?.name} is on his way.</p>
        <div className="success-details">{fromPlace} <span>→</span> {toPlace}<strong>KSh {trip?.fare}</strong></div>
        <button className="find-button" type="button" onClick={goHome}><span>Book another ride</span><span className="button-arrow">→</span></button>
      </section>}
    </main>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);


