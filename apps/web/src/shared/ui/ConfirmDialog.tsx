import { Dialog, Portal } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { ActionButton } from './ActionButton';

export function ConfirmDialog({ title, children, onClose, onConfirm, loading, confirmLabel = 'Xác nhận', cancelLabel }: {
  title: string; children?: ReactNode; onClose: () => void; onConfirm?: () => void; loading?: boolean; confirmLabel?: string;
  /** The button that keeps things as they are; name what stays when "Hủy" could read as the destructive choice. */
  cancelLabel?: string;
}) {
  return <Dialog.Root open onOpenChange={(event) => { if (!event.open && !loading) onClose(); }}>
    <Portal><Dialog.Backdrop background="rgba(0,0,0,0.6)" /><Dialog.Positioner>
      <Dialog.Content background="var(--surface)" color="fg" width="min(100% - 2 * var(--sp-4), 380px)"        border="1px solid var(--line)" borderRadius="var(--r-card)" padding="var(--sp-4)" gap="var(--sp-3)" display="flex" flexDirection="column" minWidth={0}>
        <Dialog.Header padding={0} gap={0} display="block" minWidth={0}>
          <Dialog.Title fontFamily="var(--font-display)" fontWeight={800} letterSpacing="-.01em" fontSize="var(--fs-h2)" lineHeight="var(--lh-h2)" textAlign="left" textWrap="balance">{title}</Dialog.Title>
        </Dialog.Header>
        {children && <Dialog.Body padding={0} minWidth={0} color="var(--muted)" fontSize="var(--fs-body)" lineHeight="var(--lh-body)">{children}</Dialog.Body>}
        <Dialog.Footer padding={0} display="grid" gridTemplateColumns="1fr 1fr" gap="var(--sp-2)" minWidth={0}>
          <ActionButton className="btn" onClick={onClose} disabled={loading} minHeight="48px" minWidth={0} whiteSpace="normal" gridColumn={onConfirm ? undefined : '1 / -1'}>{cancelLabel ?? (onConfirm ? 'Hủy' : 'Đóng')}</ActionButton>
          {onConfirm && <ActionButton className="btn danger" tone="danger" borderColor="var(--danger)" color="var(--danger)" loading={loading} onClick={onConfirm} minHeight="48px" minWidth={0} whiteSpace="normal">{confirmLabel}</ActionButton>}
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner></Portal>
  </Dialog.Root>;
}
