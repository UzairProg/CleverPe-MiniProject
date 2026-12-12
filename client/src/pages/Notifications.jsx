import { useEffect, useState } from 'react';
import Button from '../components/common/Button';
import SearchBar from '../components/common/SearchBar';
import { getNotifications, markAllAsRead, markAsRead } from '../services/notificationService';
import './Notifications.css';

const FILTERS = ['All', 'Unread', 'Orders', 'Merchants', 'System'];
const SIZE = 7;
const DEMO = [
  ['New High-Value Order #ORD-9482', 'Orders', 'FreshMart received a ₹24,800 bulk grocery order in Mumbai.', '2 mins ago'],
  ['New Merchant Registered', 'Merchants', 'UrbanBites (Rohan Malhotra) completed onboarding for Mumbai.', '18 mins ago'],
  ['Settlement Batch #STL-412 Completed', 'System', '₹14,62,000 settled across 48 active merchants with zero failures.', '1 hour ago'],
  ['Commission Rate Updated', 'Merchants', 'TechZone (Pune) commission adjusted from 10% to 12% by Admin.', '3 hours ago'],
  ['Order Cancellation Spike Alert', 'Orders', 'HomeEase recorded 4 order cancellations in Delhi over the last 24 hours.', 'Yesterday, 4:15 PM'],
  ['Weekly Revenue Report Ready', 'System', 'March Week 3 settlement summary is available in Reports.', 'Yesterday, 9:00 AM'],
  ['Merchant Status Changed', 'Merchants', 'CraftNest (Jaipur) was set to Inactive status by Admin.', '17 Mar, 2:30 PM'],
].map(([title, type, message, time], i) => ({ id: String(i + 1), title, type, message, time, read: i > 3 }));

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [demo, setDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getNotifications()
      .then((response) => {
        const list = response?.data ?? response;
        if (!Array.isArray(list)) throw new Error('Invalid response');
        setItems(list);
      })
      .catch(() => {
        if (import.meta.env.DEV) { setItems(DEMO); setDemo(true); }
        else setError('Could not load notifications. Refresh to try again.');
      })
      .finally(() => setLoading(false));
  }, []);

  // Pass one id to mark a single notification, or nothing to mark all.
  const mark = async (id) => {
    try {
      if (!demo) await (id ? markAsRead(id) : markAllAsRead());
      setItems((list) => list.map((n) => (!id || n.id === id ? { ...n, read: true } : n)));
      setError('');
    } catch {
      setError('Could not mark as read. Try again.');
    }
  };

  const query = search.trim().toLowerCase();
  const shown = items.filter((n) =>
    (filter === 'All' || (filter === 'Unread' ? !n.read : n.type === filter)) &&
    `${n.title} ${n.message}`.toLowerCase().includes(query));
  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const current = Math.min(page, pages);
  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="notes">
      <header className="notes-row">
        <div><h1>Notifications</h1><p>Stay updated on merchant activity, orders, settlements, and system alerts.</p></div>
        <Button className="notes-primary" disabled={!unread} onClick={() => mark()}>Mark All as Read</Button>
      </header>
      {demo && <p className="notes-notice">Showing sample notifications.</p>}
      {error && <p role="alert" className="notes-error">{error}</p>}

      <div className="notes-stats">
        {[['Total Notifications', items.length], ['Unread Alerts', unread], ['Settlement & System', items.filter((n) => n.type === 'System').length]].map(([label, value]) => (
          <div className="notes-card" key={label}><span>{label}</span><strong>{value}</strong></div>
        ))}
      </div>

      <div className="notes-row">
        <div className="notes-filters">
          {FILTERS.map((f) => (
            <button key={f} type="button" className={f === filter ? 'active' : ''} onClick={() => { setFilter(f); setPage(1); }}>{f}</button>
          ))}
        </div>
        <SearchBar className="notes-search" placeholder="Search notifications..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
      </div>

      <ul className="notes-card notes-list">
        {shown.slice((current - 1) * SIZE, current * SIZE).map((n) => (
          <li key={n.id} className="notes-row">
            <div>
              <strong>{!n.read && '● '}{n.title}</strong> <span className="notes-tag">{n.type}</span>
              <p>{n.message}</p>
            </div>
            <div className="notes-row">
              <small>{n.time}</small>
              {n.read ? <small>Read</small> : <button type="button" onClick={() => mark(n.id)}>Mark Read</button>}
            </div>
          </li>
        ))}
        {!shown.length && <li>{loading ? 'Loading notifications...' : 'No notifications found.'}</li>}
      </ul>

      <div className="notes-pagination">
        <small>{shown.length} notifications, page {current} of {pages}</small>
        <div className="notes-row">
          <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
          <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
