import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';

export default function SoldierDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [sharing, setSharing] = useState(false);
  const [pos, setPos] = useState(null);
  const [status, setStatus] = useState('Location sharing is off');
  const watchId = useRef(null);
  const lastSent = useRef(0);

  const stop = () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setSharing(false);
    setStatus('Location sharing is off');
  };

  const start = () => {
    if (!navigator.geolocation) {
      setStatus('This browser does not support location');
      return;
    }
    setSharing(true);
    setStatus('Waiting for GPS…');
    watchId.current = navigator.geolocation.watchPosition(
      async (p) => {
        const { latitude: lat, longitude: lng, accuracy } = p.coords;
        setPos({ lat, lng, accuracy });
        if (Date.now() - lastSent.current < 3000) return;
        lastSent.current = Date.now();
        try {
          await api('/location', { method: 'POST', token, body: { lat, lng, accuracy } });
          setStatus('Sharing live location with the admin');
        } catch (err) {
          setStatus(`Could not send location: ${err.message}`);
        }
      },
      (err) => {
        setStatus(err.code === 1 ? 'Location permission denied. Allow it in browser settings.' : 'Could not read GPS');
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
    );
  };

  useEffect(() => () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  const signOut = () => {
    stop();
    logout();
    navigate('/');
  };

  return (
    <div className="center-screen">
      <div className="card">
        <h1>Welcome, {user.name}</h1>
        <p className="status" aria-live="polite">{status}</p>

        {pos && (
          <p className="coords">
            {pos.lat.toFixed(5)}, {pos.lng.toFixed(5)}
            <br />
            accuracy ±{Math.round(pos.accuracy)} m
          </p>
        )}

        {sharing ? (
          <button className="btn admin" onClick={stop}>Stop sharing</button>
        ) : (
          <button className="btn soldier" onClick={start}>Start sharing location</button>
        )}
        <button className="btn ghost" onClick={signOut}>Log out</button>
      </div>
    </div>
  );
}