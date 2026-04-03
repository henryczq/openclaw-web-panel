import { useEffect, useId, useState } from 'react';
import { Alert, Spin } from 'antd';

let mermaidInitPromise: Promise<typeof import('mermaid')> | null = null;

async function loadMermaid() {
  if (!mermaidInitPromise) {
    mermaidInitPromise = import('mermaid').then((module) => {
      const mermaid = module.default;
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'loose',
        theme: 'default',
      });
      return module;
    });
  }
  return mermaidInitPromise;
}

export function MermaidDiagram({ chart }: { chart: string }) {
  const reactId = useId();
  const renderId = `mermaid-${reactId.replace(/[:]/g, '-')}`;
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;
    setLoading(true);
    setError('');
    setSvg('');

    void loadMermaid()
      .then(({ default: mermaid }) => mermaid.render(renderId, chart))
      .then((result) => {
        if (disposed) {
          return;
        }
        setSvg(result.svg);
      })
      .catch((reason) => {
        if (disposed) {
          return;
        }
        setError(reason instanceof Error ? reason.message : 'Mermaid 渲染失败');
      })
      .finally(() => {
        if (!disposed) {
          setLoading(false);
        }
      });

    return () => {
      disposed = true;
    };
  }, [chart, renderId]);

  if (loading) {
    return (
      <div style={{ minHeight: 180, display: 'grid', placeItems: 'center', background: '#fafafa', borderRadius: 8 }}>
        <Spin tip="正在加载关系图..." />
      </div>
    );
  }

  if (error) {
    return <Alert type="error" showIcon message="关系图渲染失败" description={error} />;
  }

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #f0f0f0',
        borderRadius: 8,
        padding: 12,
        overflowX: 'auto',
      }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
