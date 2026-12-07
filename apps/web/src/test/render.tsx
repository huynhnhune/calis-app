import { ChakraProvider } from '@chakra-ui/react';
import { system } from '../shared/ui/theme';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';

/** Renders with a fresh query cache that never retries. */
export function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<ChakraProvider value={system}><QueryClientProvider client={client}>{ui}</QueryClientProvider></ChakraProvider>);
}
