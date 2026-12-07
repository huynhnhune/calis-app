import { Badge, type BadgeProps } from '@chakra-ui/react';

export function StatusBadge({ className = 'pill', ...props }: BadgeProps) {
  return <Badge variant="subtle" className={className} {...props} />;
}
