import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './App';
import './i18n';
import { createStore } from './store';
import { theme } from './theme';

const savedToken = (await window.bdg?.credentials.load()) ?? null;

const store = createStore(savedToken);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </Provider>
  </StrictMode>,
);
