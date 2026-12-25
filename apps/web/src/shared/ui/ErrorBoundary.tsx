import { Component, type ReactNode } from 'react';
import { ActionButton } from './ActionButton';
import { Panel } from './Panel';

/** Shows a message in place of children that fail to render. Rendering them again with the same data would fail again, so the way out is a reload. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Panel as="section" className="card" role="alert">
      <p>Màn hình này gặp lỗi. Tải lại trang để thử lại.</p>
      <ActionButton type="button" className="btn pri" onClick={() => location.reload()}>Tải lại trang</ActionButton>
    </Panel>;
  }
}
