import { Card, type CardRootProps } from '@chakra-ui/react';

export function Panel({ tone = 'outline', className, ...props }: CardRootProps & { tone?: 'outline' | 'summary' | 'notice' }) {
  return <Card.Root variant="outline" className={className ?? 'card'} color="fg"
    bg={tone === 'notice' ? 'var(--warn-soft)' : tone === 'summary' ? '#17271e' : 'bg.panel'} {...props} />;
}
