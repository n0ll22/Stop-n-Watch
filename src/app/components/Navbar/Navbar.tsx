import React, { useState } from 'react';
import './Navbar.css';
import { NavLink } from 'react-router';
import Clock from '../Clock/Clock';
import { useTheme } from '../../ThemeContext';
import {
  FiActivity,
  FiBell,
  FiCalendar,
  FiCheck,
  FiChevronDown,
  FiChevronUp,
  FiClock,
  FiDroplet,
  FiGrid,
  FiHeart,
  FiMoon,
  FiSettings,
  FiSun,
  FiTrendingUp,
} from 'react-icons/fi';

export type NavbarRevealMode = 'edge' | 'button';

type NavbarProps = {
  revealMode: NavbarRevealMode;
  visible: boolean;
  onRevealModeChange: (mode: NavbarRevealMode) => void;
  onHide: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
};

const Navbar: React.FC<NavbarProps> = ({ revealMode, visible, onRevealModeChange, onHide, onMouseEnter, onMouseLeave }) => {
  const [openMenu, setOpenMenu] = useState<'clock' | 'health' | 'settings' | null>(null);
  const { theme, toggleTheme } = useTheme();

  const closeMenu = () => setOpenMenu(null);

  return (
    <nav
      className={`navbar${visible ? '' : ' navbar--hidden'}`}
      aria-label="Main navigation"
      aria-hidden={!visible}
      inert={!visible}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <NavLink to="/" className="navbar-brand" onClick={closeMenu}>
        <span className="icon-tile navbar-brand-icon" aria-hidden="true">
          <FiClock />
        </span>
        <span className="navbar-brand-name">
          Stop & Watch
        </span>
      </NavLink>

      <div className="navbar-clock">
        <Clock />
      </div>

      <div className="navbar-actions">
        <div className="navigation-container">
          <div
            className={`navbar-dropdown${openMenu === 'clock' ? ' is-open' : ''}`}
            onMouseEnter={() => setOpenMenu('clock')}
            onMouseLeave={closeMenu}
          >
            <button
              type="button"
              className="navbar-trigger"
              aria-expanded={openMenu === 'clock'}
              aria-controls="clock-menu"
              onClick={() => setOpenMenu((current) => (current === 'clock' ? null : 'clock'))}
            >
              <FiClock aria-hidden="true" />
              <span>Clock</span>
              <FiChevronDown className="navbar-chevron" aria-hidden="true" />
            </button>

            <div className="navbar-dropdown-menu" id="clock-menu">
              <div className="surface-card navbar-dropdown-panel">
                <NavLink to="/stopwatch" className={({ isActive }) => `navbar-dropdown-link${isActive ? ' active' : ''}`} onClick={closeMenu}>
                  <FiActivity aria-hidden="true" />
                  <span>Stopwatch</span>
                </NavLink>
                <NavLink to="/alarm" className={({ isActive }) => `navbar-dropdown-link${isActive ? ' active' : ''}`} onClick={closeMenu}>
                  <FiBell aria-hidden="true" />
                  <span>Alarm</span>
                </NavLink>
                <NavLink to="/timer" className={({ isActive }) => `navbar-dropdown-link${isActive ? ' active' : ''}`} onClick={closeMenu}>
                  <FiClock aria-hidden="true" />
                  <span>Timer</span>
                </NavLink>
                <NavLink to="/calendar" className={({ isActive }) => `navbar-dropdown-link${isActive ? ' active' : ''}`} onClick={closeMenu}>
                  <FiCalendar aria-hidden="true" />
                  <span>Calendar</span>
                </NavLink>
              </div>
            </div>
          </div>

          <div
            className={`navbar-dropdown${openMenu === 'health' ? ' is-open' : ''}`}
            onMouseEnter={() => setOpenMenu('health')}
            onMouseLeave={closeMenu}
          >
            <button
              type="button"
              className="navbar-trigger"
              aria-expanded={openMenu === 'health'}
              aria-controls="health-menu"
              onClick={() => setOpenMenu((current) => (current === 'health' ? null : 'health'))}
            >
              <FiHeart aria-hidden="true" />
              <span>Health</span>
              <FiChevronDown className="navbar-chevron" aria-hidden="true" />
            </button>

            <div className="navbar-dropdown-menu" id="health-menu">
              <div className="surface-card navbar-dropdown-panel">
                <NavLink to="/blood-sugar" className={({ isActive }) => `navbar-dropdown-link${isActive ? ' active' : ''}`} onClick={closeMenu}>
                  <FiDroplet aria-hidden="true" />
                  <span>Blood sugar</span>
                </NavLink>
                <NavLink to="/blood-pressure" className={({ isActive }) => `navbar-dropdown-link${isActive ? ' active' : ''}`} onClick={closeMenu}>
                  <FiActivity aria-hidden="true" />
                  <span>Blood pressure</span>
                </NavLink>
                <NavLink to="/calories" className={({ isActive }) => `navbar-dropdown-link${isActive ? ' active' : ''}`} onClick={closeMenu}>
                  <FiTrendingUp aria-hidden="true" />
                  <span>Calories</span>
                </NavLink>
                <NavLink to="/combinated" className={({ isActive }) => `navbar-dropdown-link${isActive ? ' active' : ''}`} onClick={closeMenu}>
                  <FiGrid aria-hidden="true" />
                  <span>All health tools</span>
                </NavLink>
              </div>
            </div>
          </div>
        </div>

        <div className="theme-toggle-container">
          <div
            className={`navbar-dropdown navbar-settings-dropdown${openMenu === 'settings' ? ' is-open' : ''}`}
            onMouseEnter={() => setOpenMenu('settings')}
            onMouseLeave={closeMenu}
          >
            <button
              type="button"
              className="icon-button icon-button--square navbar-settings-trigger"
              aria-label="Navigation settings"
              aria-expanded={openMenu === 'settings'}
              aria-controls="navbar-settings-menu"
              title="Navigation settings"
              onClick={() => setOpenMenu((current) => (current === 'settings' ? null : 'settings'))}
            >
              <FiSettings aria-hidden="true" />
            </button>
            <div className="navbar-dropdown-menu" id="navbar-settings-menu">
              <div className="surface-card navbar-dropdown-panel navbar-settings-panel">
                <p className="navbar-settings-title">Navigation behavior</p>
                <button
                  type="button"
                  className="navbar-setting-option"
                  aria-pressed={revealMode === 'edge'}
                  onClick={() => {
                    onRevealModeChange('edge');
                    closeMenu();
                  }}
                >
                  <span>
                    <strong>Hover at top edge</strong>
                    <small>Hide when the pointer leaves.</small>
                  </span>
                  {revealMode === 'edge' && <FiCheck aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  className="navbar-setting-option"
                  aria-pressed={revealMode === 'button'}
                  onClick={() => {
                    onRevealModeChange('button');
                    closeMenu();
                  }}
                >
                  <span>
                    <strong>Use the button</strong>
                    <small>Hide or show the navbar manually.</small>
                  </span>
                  {revealMode === 'button' && <FiCheck aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="icon-button icon-button--square theme-toggle"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            aria-pressed={theme === 'dark'}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            onClick={toggleTheme}
          >
            {theme === 'light' ? <FiMoon aria-hidden="true" /> : <FiSun aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="icon-button icon-button--square navbar-hide-button"
            aria-label="Hide navigation"
            title="Hide navigation"
            onClick={onHide}
          >
            <FiChevronUp aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
