import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="brand-dot" />
          <span>DeployTrack</span>
        </Link>

        <nav className="navbar-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/services"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Services
          </NavLink>
          <NavLink
            to="/deployments"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Deployments
          </NavLink>
          <NavLink
            to="/incidents"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Incidents
          </NavLink>
        </nav>

        <div className="navbar-user">
          {user && (
            <div className="user-pill">
              <span>{user.name}</span>
              <span className="role-tag">{user.role}</span>
            </div>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
