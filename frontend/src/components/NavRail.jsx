
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function NavRail({ activeSection, onSectionChange }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const items = [
    { id: 'chats', icon: '▣', label: 'Chats' },
    { id: 'groups', icon: '♟', label: 'Groups' },
    { id: 'settings', icon: '⚙', label: 'Settings' },
    { id: 'profile', icon: '👤', label: 'Profile' },
    { id: 'notifications', icon: '🔔', label: 'Notifications' },
    { id: 'help', icon: '❓', label: 'Help & Support' }
  ];

  const handleSectionChange = (section) => {
    onSectionChange(section);
    setMenuOpen(false);
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
  };

  return (
    <aside className="nav-rail">

      {/* BRAND HEADER */}
      <div className="rail-brand" title="Chatterly">
          <span className="rail-brand-icon">C.</span>
  <h1>Chatterly</h1>


        {/* MOBILE THREE DOT MENU */}
        <button
  type="button"
  className={`rail-mobile-menu ${menuOpen ? 'active' : ''}`}
  onClick={() => setMenuOpen(prev => !prev)}
  aria-label="Toggle navigation menu"
  aria-expanded={menuOpen}
>
  ⋮
</button>
      </div>

      {/* DESKTOP NAVIGATION */}
      <nav className="rail-nav" aria-label="Main navigation">
        {items.map(item => (
          <button
            key={item.id}
            className={`rail-item ${
              activeSection === item.id ? 'selected' : ''
            }`}
            onClick={() => handleSectionChange(item.id)}
            title={item.label}
          >
            <span className="rail-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* MOBILE DROPDOWN */}
      {menuOpen && (
        <div className="rail-mobile-dropdown">

          {items.map(item => (
            <button
              key={item.id}
              className={`rail-mobile-item ${
                activeSection === item.id ? 'selected' : ''
              }`}
              onClick={() => handleSectionChange(item.id)}
            >
              <span className="rail-mobile-icon">
                {item.icon}
              </span>

              <span className="rail-mobile-label">
                {item.label}
              </span>
            </button>
          ))}

          {/* MOBILE LOGOUT */}
          <div className="rail-mobile-divider" />

          <button
            className="rail-mobile-item rail-mobile-logout"
            onClick={handleLogout}
          >
            <span className="rail-mobile-icon">↪</span>
            <span className="rail-mobile-label">Logout</span>
          </button>

        </div>
      )}

      {/* DESKTOP PROFILE BOTTOM */}
      <div className="rail-bottom">

        <button
          className="rail-user"
          title={`${user?.name || 'Profile'} · Log out`}
          onClick={() => handleSectionChange('settings')}
        >
          <span className="rail-user-avatar">
            {user?.name?.[0] || 'U'}
          </span>

          <span className="rail-user-copy">
            <strong>{user?.name || 'My profile'}</strong>

            <small>
              <i />
              Online
            </small>
          </span>
        </button>

        <button className="rail-logout" onClick={logout}>
          <span>Log out</span>
        </button>

      </div>

    </aside>
  );
}
