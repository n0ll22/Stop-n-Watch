import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './app/index.css';
import { route } from './app/Router';
import { RouterProvider } from 'react-router';
import { ThemeProvider } from './app/ThemeContext';
import { initializeDataStore } from './shared/data/dataStore';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('The application root element was not found.');

const root = createRoot(rootElement);

const renderApp = () => {
  root.render(
    <StrictMode>
      <ThemeProvider>
        <RouterProvider router={route}></RouterProvider>
      </ThemeProvider>
    </StrictMode>,
  );
};

const startApplication = async () => {
  try {
    await initializeDataStore();
    renderApp();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The local SQLite database could not be opened.';
    root.render(
      <main className="database-startup-error" role="alert">
        <section>
          <h1>Local database unavailable</h1>
          <p>{message}</p>
          <button type="button" onClick={() => void startApplication()}>Try again</button>
        </section>
      </main>,
    );
  }
};

void startApplication();
