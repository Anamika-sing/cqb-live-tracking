import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { io } from 'socket.io-client';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';

const SOCKET_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api$/, '');

const icon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const ONLINE_WITHIN_MS = 30000;
const isOnline = (s) => s.updatedAt && Date.now() - new Date(s.updatedAt).getTime() < ONLINE_WITHIN_MS;

function Recenter({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 16);
  }, [target, map]);
  return null;
}

export default function AdminDashboard() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const [soldiers, setSoldiers] = useState([]);
  const [focus, setFocus] = useState(null);
  const [form, setForm] = useState({ name: '', username: '', password: '' });
  const [msg, setMsg] = useState('');
    const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');

  const changePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    try {
      await api('/auth/password', { method: 'PUT', token, body: pw });
      setPw({ currentPassword: '', newPassword: '' });
      setPwMsg('Password updated');
    } catch (err) {
      setPwMsg(err.message);
    }
  };
  const [, setTick] = useState(0);

  const load = useCallback(async () => {
    try {
      setSoldiers(await api('/location', { token }));
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/login/admin');
      }
    }
  }, [token, logout, navigate]);

  // pehli baar list laao, aur 15 second mein ek baar backup refresh
  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  // live updates (socket.io)
  useEffect(() => {
    const socket = io(SOCKET_URL, { auth: { token } });
    socket.on('location:update', (u) => {
      setSoldiers((prev) => prev.map((s) => (s.id === u.id ? { ...s, ...u } : s)));
    });
    return () => socket.disconnect();
  }, [token]);

  // online/offline dot ko taaza rakhne ke liye
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 5000);
    return () => clearInterval(t);
  }, []);

  const addSoldier = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api('/auth/soldiers', { method: 'POST', token, body: form });
      setForm({ name: '', username: '', password: '' });
      setMsg('Soldier added');
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const removeSoldier = async (s) => {
    if (!window.confirm(`Remove ${s.name}?`)) return;
    await api(`/auth/soldiers/${s.id}`, { method: 'DELETE', token });
    load();
  };

  const withPos = soldiers.filter((s) => s.lat !== null);

  return (
    <div className="admin-layout">
      <aside className="panel">
        <div className="panel-head">
          <h2>{user.name}</h2>
          <button className="btn ghost small" onClick={() => { logout(); navigate('/'); }}>
            Log out
          </button>
        </div>

        <h3>Soldiers ({soldiers.length})</h3>
        <ul className="soldier-list">
          {soldiers.length === 0 && <li className="muted">No soldiers yet. Add one below.</li>}
          {soldiers.map((s) => (
            <li key={s.id}>
              <button
                className="soldier-row"
                disabled={s.lat === null}
                onClick={() => setFocus({ lat: s.lat, lng: s.lng })}
              >
                <span className={`dot ${isOnline(s) ? 'on' : 'off'}`} />
                <span>
                  <strong>{s.name}</strong>
                  <small>
                    {s.updatedAt
                      ? `${isOnline(s) ? 'Live' : 'Last seen'} ${new Date(s.updatedAt).toLocaleTimeString()}`
                      : 'No location yet'}
                  </small>
                </span>
              </button>
              <button className="link-danger" onClick={() => removeSoldier(s)}>Remove</button>
            </li>
          ))}
        </ul>

        <h3>Add soldier</h3>
        <form onSubmit={addSoldier}>
          <input className="field" placeholder="Full name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="field" placeholder="Username" value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })} required />
          <input className="field" type="password" placeholder="Password (min 6 characters)" minLength={6}
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <button className="btn soldier small">Add soldier</button>
          {msg && <p className="status">{msg}</p>}
        </form>
                  <h3>Change password</h3>
        <form onSubmit={changePassword}>
          <input className="field" type="password" placeholder="Current password" value={pw.currentPassword}
            onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
          <input className="field" type="password" placeholder="New password (min 6 characters)" minLength={6}
            value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
          <button className="btn admin small">Update password</button>
          {pwMsg && <p className="status">{pwMsg}</p>}
        </form>
      </aside>

      <main className="map-wrap">
        <MapContainer center={[23.18, 80.0]} zoom={5} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {withPos.map((s) => (
            <Marker key={s.id} position={[s.lat, s.lng]} icon={icon}>
              <Popup>
                <strong>{s.name}</strong>
                <br />
                {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                <br />
                Updated {new Date(s.updatedAt).toLocaleTimeString()}
              </Popup>
            </Marker>
          ))}
          <Recenter target={focus} />
        </MapContainer>
      </main>
    </div>
  );
}