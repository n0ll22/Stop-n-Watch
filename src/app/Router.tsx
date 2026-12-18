import { createBrowserRouter } from 'react-router';
import App from './App';
import HomePage from '../features/home/HomePage';
import AlarmPage from '../features/alarm/AlarmPage';
import BloodPressurePage from '../features/blood-pressure/BloodPressurePage';
import BloodSugarPage from '../features/blood-sugar/BloodSugarPage';
import CombinatedPage from '../features/health-overview/CombinatedPage';
import CaloriesPage from '../features/calories/CaloriesPage';
import CalendarPage from '../features/calendar/CalendarPage';

export const route = createBrowserRouter([
  {
    path: '/',
    Component: App,
    children: [
      { index: true, Component: HomePage },
      { path: 'timer', Component: () => null },
      { path: 'calendar', Component: CalendarPage },
      { path: 'stopwatch', Component: () => null },
      { path: 'alarm', Component: AlarmPage },
      { path: 'blood-pressure', Component: BloodPressurePage },
      { path: 'blood-sugar', Component: BloodSugarPage },
      { path: 'calories', Component: CaloriesPage },
      { path: 'combinated', Component: CombinatedPage },
    ],
  },
]);
