import { Alert, Modal } from 'antd';
import { MarkdownArticle } from '../about/MarkdownArticle.js';

export function BuiltinPluginDocModal({
  open,
  title,
  markdown,
  error,
  onClose,
}: {
  open: boolean;
  title: string;
  markdown?: string;
  error?: string;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      footer={null}
      onCancel={onClose}
      width={860}
      destroyOnClose
    >
      {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} /> : null}
      {markdown ? <MarkdownArticle markdown={markdown} /> : null}
    </Modal>
  );
}
