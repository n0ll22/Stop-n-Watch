import React from 'react';
import { NavLink } from 'react-router';
import { FiActivity, FiArrowUpRight, FiBell, FiCalendar, FiClock, FiDroplet, FiGrid, FiHeart, FiTrendingUp } from 'react-icons/fi';
import './HomePage.css';

const HomePage: React.FC = () => {
  return (
    <main className="home-page">
      <section className="surface-card home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="home-eyebrow">A little more in rhythm</p>
          <h1 id="home-title">
            Make time for
            <span> what matters.</span>
          </h1>
          <p className="home-hero-description">
            Simple tools for your routines, your wellbeing, and everything in between.
          </p>
        </div>
        <div className="home-hero-art" aria-hidden="true">
          <div className="home-orbit home-orbit-outer" />
          <div className="home-orbit home-orbit-inner" />
          <div className="icon-tile home-clock-mark">
            <FiClock />
          </div>
          <div className="home-hero-note">
            <span className="home-hero-note-dot" />
            Make every minute count
          </div>
        </div>
      </section>

      <div className="home-tool-sections">
        <section className="surface-card home-tool-section" aria-labelledby="time-tools-title">
          <header className="home-section-heading">
            <span className="icon-tile home-section-icon home-section-icon--time" aria-hidden="true">
              <FiClock />
            </span>
            <div>
              <h2 id="time-tools-title">Time tools</h2>
              <p>Keep your day moving at your pace.</p>
            </div>
            <span className="home-section-count">04 tools</span>
          </header>

          <div className="home-card-grid">
            <NavLink className="interactive-card home-tool-card" to="/alarm">
              <span className="icon-tile home-tool-icon home-tool-icon--blue" aria-hidden="true">
                <FiBell />
              </span>
              <span className="home-tool-copy">
                <span className="home-card-title">Alarm</span>
                <span className="home-card-description">Set a reminder with your favorite tone.</span>
              </span>
              <FiArrowUpRight className="home-card-arrow" aria-hidden="true" />
            </NavLink>

            <NavLink className="interactive-card home-tool-card" to="/stopwatch">
              <span className="icon-tile home-tool-icon home-tool-icon--purple" aria-hidden="true">
                <FiActivity />
              </span>
              <span className="home-tool-copy">
                <span className="home-card-title">Stopwatch</span>
                <span className="home-card-description">Track elapsed time, down to the second.</span>
              </span>
              <FiArrowUpRight className="home-card-arrow" aria-hidden="true" />
            </NavLink>

            <NavLink className="interactive-card home-tool-card" to="/timer">
              <span className="icon-tile home-tool-icon home-tool-icon--sage" aria-hidden="true">
                <FiClock />
              </span>
              <span className="home-tool-copy">
                <span className="home-card-title">Timer</span>
                <span className="home-card-description">Set a countdown and stay on track.</span>
              </span>
              <FiArrowUpRight className="home-card-arrow" aria-hidden="true" />
            </NavLink>

            <NavLink className="interactive-card home-tool-card" to="/calendar">
              <span className="icon-tile home-tool-icon home-tool-icon--blue" aria-hidden="true">
                <FiCalendar />
              </span>
              <span className="home-tool-copy">
                <span className="home-card-title">Calendar</span>
                <span className="home-card-description">Browse your day, week, month, and year.</span>
              </span>
              <FiArrowUpRight className="home-card-arrow" aria-hidden="true" />
            </NavLink>
          </div>
        </section>

        <section className="surface-card home-tool-section" aria-labelledby="health-tools-title">
          <header className="home-section-heading">
            <span className="icon-tile home-section-icon home-section-icon--health" aria-hidden="true">
              <FiHeart />
            </span>
            <div>
              <h2 id="health-tools-title">Health tools</h2>
              <p>A few helpful ways to keep an eye on your wellbeing.</p>
            </div>
            <span className="home-section-count">04 tools</span>
          </header>

          <div className="home-card-grid">
            <NavLink className="interactive-card home-tool-card" to="/blood-sugar">
              <span className="icon-tile home-tool-icon home-tool-icon--sand" aria-hidden="true">
                <FiDroplet />
              </span>
              <span className="home-tool-copy">
                <span className="home-card-title">Blood sugar</span>
                <span className="home-card-description">Record and review blood sugar readings.</span>
              </span>
              <FiArrowUpRight className="home-card-arrow" aria-hidden="true" />
            </NavLink>

            <NavLink className="interactive-card home-tool-card" to="/blood-pressure">
              <span className="icon-tile home-tool-icon home-tool-icon--rose" aria-hidden="true">
                <FiHeart />
              </span>
              <span className="home-tool-copy">
                <span className="home-card-title">Blood pressure</span>
                <span className="home-card-description">Keep your blood pressure measurements together.</span>
              </span>
              <FiArrowUpRight className="home-card-arrow" aria-hidden="true" />
            </NavLink>

            <NavLink className="interactive-card home-tool-card" to="/calories">
              <span className="icon-tile home-tool-icon home-tool-icon--sage" aria-hidden="true">
                <FiTrendingUp />
              </span>
              <span className="home-tool-copy">
                <span className="home-card-title">Calories</span>
                <span className="home-card-description">Check your calorie estimates and daily totals.</span>
              </span>
              <FiArrowUpRight className="home-card-arrow" aria-hidden="true" />
            </NavLink>

            <NavLink className="interactive-card home-tool-card" to="/combinated">
              <span className="icon-tile home-tool-icon home-tool-icon--purple" aria-hidden="true">
                <FiGrid />
              </span>
              <span className="home-tool-copy">
                <span className="home-card-title">Health overview</span>
                <span className="home-card-description">Bring your health tools together in one view.</span>
              </span>
              <FiArrowUpRight className="home-card-arrow" aria-hidden="true" />
            </NavLink>
          </div>
        </section>
      </div>
    </main>
  );
};

export default HomePage;
