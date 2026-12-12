import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogOut, Pencil, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { changePassword, getPreferences, savePreferences, updateProfile } from '../services/settingsService';
import './Settings.css';

const PREFS = [
  ['email', 'Email Notifications'], ['orders', 'Order Updates'], ['merchants', 'Merchant Updates'],
  ['customers', 'Customer Updates'], ['system', 'System Alerts'],
];
const DEFAULT_PREFS = { email: true, orders: true, merchants: true, customers: false, system: true };
const PASSWORD_FIELDS = [['current', 'Current Password'], ['next', 'New Password'], ['confirm', 'Confirm New Password']];

// In development the settings API may not exist yet, so changes stay on this page only.
async function persist(call, markLocal) {
  try {
    await call();
  } catch (error) {
    if (!import.meta.env.DEV) throw error;
    markLocal(true);
  }
}

function browserName() {
  const ua = navigator.userAgent;
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/')) return 'Chrome';
  if (ua.includes('Firefox/')) return 'Firefox';
  return ua.includes('Safari/') ? 'Safari' : 'This browser';
}

function formatDateTime(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';
}

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', designation: '' });
  const [editing, setEditing] = useState(null);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [showAll, setShowAll] = useState(false);
  const [shown, setShown] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [localOnly, setLocalOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const status = user ? (user.isActive === false ? 'Inactive' : 'Active') : 'Not signed in';

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name ?? '', email: user.email ?? '', phone: user.phone ?? '', designation: user.designation ?? user.role ?? '' });
    }
  }, [user]);

  useEffect(() => {
    getPreferences()
      .then((response) => setPrefs({ ...DEFAULT_PREFS, ...(response?.data ?? response) }))
      .catch(() => setPrefs(DEFAULT_PREFS));
  }, []);

  const say = (type, text) => setMessage({ type, text });

  const togglePref = async (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      await persist(() => savePreferences(next), setLocalOnly);
    } catch {
      setPrefs(prefs);
      say('error', 'Could not save your preference. Try again.');
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    const { current, next, confirm } = passwords;
    if (next.length < 8) return say('error', 'New password must be at least 8 characters.');
    if (next !== confirm) return say('error', 'New password and confirmation do not match.');
    if (next === current) return say('error', 'New password must be different from the current one.');
    setBusy(true);
    try {
      await changePassword(current, next);
      setPasswords({ current: '', next: '', confirm: '' });
      say('success', 'Password updated.');
    } catch (error) {
      say('error', error.response?.data?.message || 'Could not update the password.');
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await persist(() => updateProfile(editing), setLocalOnly);
      setProfile(editing);
      setEditing(null);
      say('success', 'Profile updated.');
    } catch (error) {
      say('error', error.response?.data?.message || 'Could not update the profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    try { await logout(); } catch (error) { console.error('Logout error:', error); }
    navigate('/login', { replace: true });
  };

  return (
    <div className="settings">
      <h1>Settings</h1>
      <p className="settings-sub">Manage your account preferences and security.</p>
      {localOnly && <p className="settings-note">Settings API not connected: changes are kept on this page only.</p>}
      {message.text && <p role="alert" className={`settings-note ${message.type}`}>{message.text}</p>}

      <div className="settings-grid">
        <div className="settings-col">
          <form className="settings-card" onSubmit={submitPassword}>
            <h2>Account Security <small>Change Password</small></h2>
            {PASSWORD_FIELDS.map(([key, label]) => (
              <label key={key}>{label}
                <span className="settings-input">
                  <input
                    type={showAll || shown[key] ? 'text' : 'password'}
                    required
                    autoComplete={key === 'current' ? 'current-password' : 'new-password'}
                    placeholder={key === 'current' ? '' : key === 'next' ? 'Enter new password' : 'Re-enter new password'}
                    value={passwords[key]}
                    onChange={(e) => setPasswords({ ...passwords, [key]: e.target.value })}
                  />
                  <button type="button" aria-label={`Show or hide ${label}`} onClick={() => setShown({ ...shown, [key]: !shown[key] })}>
                    {shown[key] ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </span>
              </label>
            ))}
            <div className="settings-row">
              <label className="settings-check"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show/Hide Password</label>
              <button type="submit" className="settings-primary" disabled={busy}>Update Password</button>
            </div>
          </form>

          <section className="settings-card">
            <div className="settings-row"><h2>Account Session</h2><span className={`settings-badge ${user ? 'on' : ''}`}>{user ? 'Active' : 'Not signed in'}</span></div>
            <dl className="settings-pair">
              <div><dt>Last Login</dt><dd>{formatDateTime(user?.lastLogin)}</dd></div>
              <div><dt>Active Session</dt><dd>{browserName()}</dd></div>
            </dl>
            <div className="settings-end">
              <button type="button" className="settings-logout" onClick={handleLogout}><LogOut size={13} /> Logout</button>
            </div>
          </section>
        </div>

        <div className="settings-col">
          <section className="settings-card">
            <h2>Notification Preferences</h2>
            {PREFS.map(([key, label]) => (
              <div className="settings-pref" key={key}>
                {label}
                <button type="button" role="switch" aria-checked={prefs[key]} aria-label={label}
                  className={`settings-switch ${prefs[key] ? 'on' : ''}`} onClick={() => togglePref(key)} />
              </div>
            ))}
          </section>

          <section className="settings-card">
            <div className="settings-row"><h2>Admin Profile</h2><span className={`settings-badge ${status === 'Active' ? 'on' : ''}`}>{status}</span></div>
            <div className="settings-person">
              <span className="settings-avatar" />
              <div>
                <strong>{profile.name || '—'}</strong>
                <p>
                  Role:{' '}
                  {profile.designation ||
                    (user?.role
                      ? user.role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                      : '—')}
                </p>
                <p>Account Status: {status}</p>
              </div>
            </div>
            <dl className="settings-pair">
              <div><dt>Email Address</dt><dd>{profile.email || '—'}</dd></div>
              <div><dt>Phone Number</dt><dd>{profile.phone || '—'}</dd></div>
            </dl>
            <div className="settings-end">
              <button type="button" className="settings-primary" onClick={() => setEditing(profile)}><Pencil size={12} /> Edit Profile</button>
            </div>
          </section>
        </div>
      </div>

      {editing && (
        <div className="settings-overlay" onClick={() => !busy && setEditing(null)}>
          <form className="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-edit-title" onSubmit={saveProfile} onClick={(e) => e.stopPropagation()}>
            <div className="settings-row">
              <h2 id="settings-edit-title">Edit Profile</h2>
              <button type="button" aria-label="Close" className="settings-icon" onClick={() => setEditing(null)}><X size={15} /></button>
            </div>
            {[['name', 'Full Name', 'text'], ['email', 'Email Address', 'email'], ['phone', 'Phone Number', 'tel'], ['designation', 'Designation', 'text']].map(([key, label, type]) => (
              <label key={key}>{label}
                <input type={type} required={key !== 'phone'} value={editing[key]} onChange={(e) => setEditing({ ...editing, [key]: e.target.value })} />
              </label>
            ))}
            <div className="settings-end">
              <button type="button" className="settings-cancel" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="settings-primary" disabled={busy}>{busy ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
