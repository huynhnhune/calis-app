import { Dialog, Portal } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { ActionButton } from './ActionButton';

export function ConfirmDialog({ title, children, onClose, onConfirm, loading, confirmLabel = 'Xác nhận', cancelLabel }: {
  title: string; children?: ReactNode; onClose: () => void; onConfirm?: () => void; loading?: boolean; confirmLabel?: string;
  /** The button that keeps things as they are; name what stays when "Hủy" could read as the destructive choice. */
  cancelLabel?: string;
}) {
  return <Dialog.Root open onOpenChange={(event) => { if (!event.open && !loading) onClose(); }}>
    <Portal><Dialog.Backdrop /><Dialog.Positioner>
      <Dialog.Content background="var(--surface)" color="fg" width="min(100% - 2 * var(--sp-4), 380px)" maxWidth="min(100% - 2 * var(--sp-4), 380px)"
        border="1px solid var(--line)" borderRadius="var(--r-card)" padding="var(--sp-4)" gap="var(--sp-3)" display="flex" flexDirection="column" minWidth={0}>
        <Dialog.Header padding={0} gap={0} display="block" minWidth={0}>
          <Dialog.Title fontSize="var(--fs-h2)" lineHeight="var(--lh-h2)" fontWeight={800} textAlign="left">{title}</Dialog.Title>
        </Dialog.Header>
        {children && <Dialog.Body padding={0} minWidth={0} fontSize="var(--fs-body)" lineHeight="var(--lh-body)">{children}</Dialog.Body>}
        <Dialog.Footer padding={0} display="flex" flexWrap="wrap" gap="var(--sp-2)" justifyContent="flex-end" minWidth={0}>
          <ActionButton tone="ghost" onClick={onClose} disabled={loading} minHeight="44px" minWidth={0} flex="1 1 auto">{cancelLabel ?? (onConfirm ? 'Hủy' : 'Đóng')}</ActionButton>
          {onConfirm && <ActionButton tone="danger" loading={loading} onClick={onConfirm} minHeight="44px" minWidth={0} flex="1 1 auto">{confirmLabel}</ActionButton>}
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner></Portal>
  </Dialog.Root>;
}
