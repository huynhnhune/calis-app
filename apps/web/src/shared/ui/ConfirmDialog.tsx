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
      <Dialog.Content background="bg.panel" color="fg">
        <Dialog.Header><Dialog.Title>{title}</Dialog.Title></Dialog.Header>
        {children && <Dialog.Body>{children}</Dialog.Body>}
        <Dialog.Footer>
          <ActionButton tone="ghost" onClick={onClose} disabled={loading}>{cancelLabel ?? (onConfirm ? 'Hủy' : 'Đóng')}</ActionButton>
          {onConfirm && <ActionButton tone="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</ActionButton>}
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner></Portal>
  </Dialog.Root>;
}
