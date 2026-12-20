const TABS = ['today', 'schedule', 'group', 'me', 'assign'];

export function tabHashFor(url: string): string {
  const tab = url.split('#')[1]?.split('/')[0] ?? '';
  return TABS.includes(tab) ? `#${tab}` : '#today';
}
