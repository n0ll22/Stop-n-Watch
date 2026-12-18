import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { readStoredData, writeStoredData } from '../shared/data/dataStore';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  storageError: string;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = readStoredData<unknown>('theme', null);

    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    void writeStoredData('theme', nextTheme)
      .then(() => {
        setTheme(nextTheme);
        setStorageError('');
      })
      .catch((error: unknown) => {
        setStorageError(error instanceof Error ? error.message : 'The theme could not be saved.');
      });
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, storageError }}>
      {storageError && <p className="theme-storage-error" role="alert">{storageError}</p>}
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }

  return context;
};
