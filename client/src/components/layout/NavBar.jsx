import { Search, Bell } from 'lucide-react';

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

        <button className="icon-button has-dot" aria-label="Notifications">
          <Bell size={17} />
        </button>

        <div className="navbar-profile">
          <span className="avatar" />
          <span>Admin</span>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
