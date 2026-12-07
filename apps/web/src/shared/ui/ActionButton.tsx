import { Button, type ButtonProps } from '@chakra-ui/react';

export function ActionButton({ className, tone, ...props }: ButtonProps & { tone?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  const classes = className?.split(/\s+/) ?? [];
  const variant = tone === 'primary' || classes.includes('pri') ? 'solid' : tone === 'ghost' || classes.includes('ghost') ? 'ghost' : 'outline';
  return <Button type="button" variant={variant} unstyled={!tone && !classes.includes('btn')}
    color={tone === 'danger' ? 'danger' : undefined} className={className} {...props} />;
}
