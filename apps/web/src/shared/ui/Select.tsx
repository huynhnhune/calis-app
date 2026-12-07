import { NativeSelect } from '@chakra-ui/react';
import type { ComponentProps } from 'react';

export function Select({ disabled, ...props }: ComponentProps<typeof NativeSelect.Field> & { disabled?: boolean }) {
  return <NativeSelect.Root disabled={disabled} unstyled display="contents">
    <NativeSelect.Field {...props} />
  </NativeSelect.Root>;
}
