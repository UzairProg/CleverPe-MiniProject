import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';

import './AdminLayout.css';

const titles = {
  '/merchants': 'Merchants',
  '/customers': 'Customers',
  '/orders': 'Orders',
  '/reports': 'Reports',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
};

function AdminLayout() {
  const { pathname } = useLocation();
  const [range, setRange] = useState('month');
  const isDashboard = pathname === '/' || pathname === '/dashboard';

  return (
    <div className="admin-layout">
      <Sidebar />

      <div className="admin-main">
        <Navbar
          isDashboard={isDashboard}
          title={titles[pathname] || 'Admin'}
          range={range}
          onRangeChange={setRange}
        />

        <main className="admin-content">
          <Outlet context={{ range }} />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
