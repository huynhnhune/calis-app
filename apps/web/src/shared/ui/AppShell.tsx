import { Box, Container, Link } from '@chakra-ui/react';
import type { ReactNode } from 'react';

export function AppShell({ header, children, tabs, active }: {
  header: ReactNode | null; children: ReactNode; active: string;
  tabs: Array<{ id: string; label: string; icon: ReactNode; alert?: string }>;
}) {
  return <>
    {header && <Box as="header" className="top"><Container className="top-in">{header}</Container></Box>}
    <Container as="main" className="app">{children}</Container>
    <Box as="nav" className="nav" aria-label="Điều hướng"><Container className="nav-in">
      {tabs.map(({ id, label, icon, alert }) => <Link key={id} href={`#${id}`}
        aria-current={active === id ? 'page' : undefined} aria-label={alert}>
        {alert && <i className="nav-dot" aria-hidden="true" />}{icon}<span>{label}</span>
      </Link>)}
    </Container></Box>
  </>;
}
