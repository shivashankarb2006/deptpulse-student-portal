import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  UserPlus,
  Mail,
  LogOut,
  LogIn,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    toast.info('Demo session ended.');
    navigate('/login');
  };

  const navClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <GraduationCap size={20} />
          </span>
          <span>
            DeptPulse
            <span className="brand-sub">Student Records Portal</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {isAuthenticated && (
            <>
              <NavLink to="/" end className={navClass}>
                <LayoutDashboard size={16} />
                Dashboard
              </NavLink>
              <NavLink to="/students/new" className={navClass}>
                <UserPlus size={16} />
                Add Student
              </NavLink>
            </>
          )}
          <NavLink to="/contact" className={navClass}>
            <Mail size={16} />
            Contact Form
          </NavLink>
        </nav>

        <div className="nav-right">
          {isAuthenticated ? (
            <>
              <div className="user-pill" title={`${user?.email} (Demo Mode)`}>
                <span className="user-avatar" aria-hidden="true">
                  {(user?.name || 'D').slice(0, 1).toUpperCase()}
                </span>
                <span className="user-name">{user?.name}</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                <LogIn size={15} />
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div className={`mobile-drawer${menuOpen ? ' open' : ''}`}>
        {isAuthenticated ? (
          <>
            <NavLink to="/" end className={navClass} onClick={closeMenu}>
              <LayoutDashboard size={16} />
              Dashboard
            </NavLink>
            <NavLink to="/students/new" className={navClass} onClick={closeMenu}>
              <UserPlus size={16} />
              Add Student
            </NavLink>
            <NavLink to="/contact" className={navClass} onClick={closeMenu}>
              <Mail size={16} />
              Contact Form
            </NavLink>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={15} />
              Logout ({user?.name})
            </button>
          </>
        ) : (
          <>
            <NavLink to="/contact" className={navClass} onClick={closeMenu}>
              <Mail size={16} />
              Contact Form
            </NavLink>
            <Link to="/login" className="btn btn-secondary btn-sm" onClick={closeMenu}>
              <LogIn size={15} />
              Sign In
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
              Register
            </Link>
          </>
        )}
      </div>
    </header>
  );
};
