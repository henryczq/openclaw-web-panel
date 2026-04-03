import type { ReactNode } from 'react';
import { Space, Typography } from 'antd';

const { Text } = Typography;

export type DescribedSelectOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

export function buildDescribedSelectOptions<T extends DescribedSelectOption>(options: T[]): T[] {
  return options.map((option) => ({ ...option }));
}

export function renderDescribedSelectOption(
  option: { data?: Partial<DescribedSelectOption> } | Partial<DescribedSelectOption>,
): ReactNode {
  const rawOption = option as Partial<DescribedSelectOption> & {
    data?: Partial<DescribedSelectOption>;
  };
  const data: Partial<DescribedSelectOption> = rawOption.data ?? rawOption;

  return (
    <Space direction="vertical" size={0} style={{ display: 'flex' }}>
      <Text strong>{String(data.label ?? data.value ?? '')}</Text>
      {data.description ? (
        <Text type="secondary" style={{ fontSize: 12, lineHeight: 1.4, whiteSpace: 'normal' }}>
          {data.description}
        </Text>
      ) : null}
    </Space>
  );
}
