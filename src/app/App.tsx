
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { FiChevronDown } from 'react-icons/fi';
import { readStoredData, writeStoredData } from '../shared/data/dataStore';
import Navbar, { type NavbarRevealMode } from './components/Navbar/Navbar';
import CalendarAlarmManager from '../features/calendar/components/CalendarAlarmManager';
import AlarmManager from '../features/alarm/components/AlarmManager';
import TimerPage from '../features/timer/TimerPage';
import StopwatchPage from '../features/stopwatch/StopwatchPage';
import './App.css';

function App() {
  const { pathname } = useLocation();
  const currentPath = pathname.replace(/\/+$/, '') || '/';
  const isTimerPage = currentPath === '/timer';
  const isStopwatchPage = currentPath === '/stopwatch';
  const [navbarRevealMode, setNavbarRevealMode] = useState<NavbarRevealMode>(() => {
    const savedMode = readStoredData<unknown>('navbar-reveal-mode', null);
    return savedMode === 'edge' || savedMode === 'button' ? savedMode : 'button';
  });
  const [navbarVisible, setNavbarVisible] = useState(() => {
    return readStoredData<unknown>('navbar-reveal-mode', null) !== 'edge';
  });
  const [storageError, setStorageError] = useState('');

  const handleNavbarPointerEnter = () => {
    if (navbarRevealMode === 'edge') setNavbarVisible(true);
  };

  const handleNavbarPointerLeave = () => {
    if (navbarRevealMode === 'edge') setNavbarVisible(false);
  };

  const handleRevealModeChange = async (mode: NavbarRevealMode) => {
    try {
      await writeStoredData('navbar-reveal-mode', mode);
      setNavbarRevealMode(mode);
      setNavbarVisible(true);
      setStorageError('');
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'The navigation setting could not be saved.');
    }
  };

  return (
    <div className={`app-shell app-shell--navbar-${navbarVisible ? 'visible' : 'hidden'}`}>
      {storageError && <p className="theme-storage-error" role="alert">{storageError}</p>}
      <Navbar
        revealMode={navbarRevealMode}
        visible={navbarVisible}
        onRevealModeChange={handleRevealModeChange}
        onHide={() => setNavbarVisible(false)}
        onMouseEnter={handleNavbarPointerEnter}
        onMouseLeave={handleNavbarPointerLeave}
      />
      {navbarRevealMode === 'edge' && !navbarVisible && (
        <div
          className="navbar-edge-trigger"
          aria-hidden="true"
          onMouseEnter={handleNavbarPointerEnter}
        >
          <span />
          <span />
        </div>
      )}
      {!navbarVisible && (
        <button
          className="navbar-reveal-button"
          type="button"
          aria-label="Show navigation"
          title="Show navigation"
          onClick={() => setNavbarVisible(true)}
        >
          <FiChevronDown aria-hidden="true" />
        </button>
      )}
      <Outlet />
      <div className={`tool-layer ${isTimerPage || isStopwatchPage ? 'tool-layer--page' : 'tool-layer--floating'}`}>
        <TimerPage mini={!isTimerPage} />
        <StopwatchPage mini={!isStopwatchPage} />
      </div>
      <CalendarAlarmManager />
      <AlarmManager />
    </div>
  );
}

export default App;
