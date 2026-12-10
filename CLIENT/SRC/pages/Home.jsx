import { useNavigate } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();
  return (
    <div className="center-screen">
      <div className="card">
        <h1>CQB Live Tracking System</h1>

        <button className="btn admin" onClick={() => navigate('/login/admin')}>
          Admin login
        </button>
        <button className="btn soldier" onClick={() => navigate('/login/soldier')}>
          Soldier login
        </button>

        <p className="footer">Secure Military Location Monitoring</p>
      </div>
    </div>
  );
}