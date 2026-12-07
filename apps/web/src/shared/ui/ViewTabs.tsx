import { Tabs } from '@chakra-ui/react';
import type { ReactNode } from 'react';

export function ViewTabs<T extends string>({ label, value, options, onChange, hideList, children }: {
  label: string; value: T; options: Array<[T, string]>; onChange: (next: T) => void; hideList?: boolean; children: ReactNode;
}) {
  return <Tabs.Root className="screen" value={value} unstyled
    onValueChange={({ value: next }) => {
      const selected = options.find(([key]) => key === next);
      if (selected) onChange(selected[0]);
    }}>
    {!hideList && <Tabs.List className="seg" aria-label={label}>
      {options.map(([key, text]) => <Tabs.Trigger key={key} value={key}>{text}</Tabs.Trigger>)}
    </Tabs.List>}
    {options.map(([key]) => <Tabs.Content key={key} value={key}>
      {key === value && <div className="screen">{children}</div>}
    </Tabs.Content>)}
  </Tabs.Root>;
}
