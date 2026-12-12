import { Search, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';

function Navbar({ isDashboard, title }) {
  return (
    <header className="navbar">
      <div className="navbar-title">
        {isDashboard && (
          <>
            <h1>Good Morning, Admin 👋</h1>
            <p>Here's what's happening with your business today.</p>
          </>
        )}
      </div>

      <div className="navbar-actions">
        <button className="icon-button" aria-label="Search">
          <Search size={17} />
        </button>
        <Link className="icon-button has-dot" to="/notifications" aria-label="Notifications">
          <Bell size={17} />
        </Link>

        <Link className="navbar-profile" to="/settings" aria-label="Open admin profile settings">
          <span className="avatar" />
          <span>Admin</span>
        </Link>
      </div>
    </header>
  );
}

export default Navbar;
