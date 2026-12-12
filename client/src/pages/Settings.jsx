import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Settings.css';

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const status = user ? (user.isActive === false ? 'Inactive' : 'Active') : 'Not signed in';

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const details = [
    ['Admin Name', user?.name],
    ['Email Address', user?.email],
    ['Account Role', user?.role],
    ['Account Status', status],
  ];

  return (
    <div className="settings">
      <h1>Settings</h1>
      <p>Manage your account and application preferences.</p>

      <section className="settings-card">
        <div className="settings-head">
          <h2>Profile Information</h2>
          <span className={`settings-badge ${status === 'Active' ? 'on' : ''}`}>{status}</span>
        </div>
        <dl>
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="settings-card settings-session">
        <div>
          Session Status
          <strong className={user ? 'on' : ''}>{user ? 'Active' : 'Not signed in'}</strong>
        </div>
        <button type="button" onClick={handleLogout}>Logout</button>
      </section>
    </div>
  );
}
