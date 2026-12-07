import { ChakraProvider } from '@chakra-ui/react';
import { system } from '../shared/ui/theme';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../shared/styles/app.css';
import { App } from './App';

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ChakraProvider value={system}><QueryClientProvider client={client}><App /></QueryClientProvider></ChakraProvider>
  </StrictMode>,
);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined);
