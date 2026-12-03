import React from 'react';

const PanelChip: React.FC<{ quantity: number; code: string; className?: string; title?: string }> = ({
  quantity,
  code,
  className = 'bg-gray-100 border-gray-200 text-gray-700',
  title,
}) => (
  <span
    title={title}
    className={`inline-flex whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium ${className}`}
  >
    {quantity} × {code}
  </span>
);

export default PanelChip;
