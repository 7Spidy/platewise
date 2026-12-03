import React from 'react';
import { T } from '../tokens.jsx';

export default function PWLeader({ label, value, unit, onClick, right, strong = true, wrap = false }) {
  const Tag = onClick ? 'button' : 'div';
  const labelStyle = wrap
    ? { whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip', overflowWrap: 'break-word', minWidth: 0, flex: '0 1 auto' }
    : { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flexShrink: 1 };
  const valueStyle = wrap
    ? { fontWeight: strong ? 600 : 400, fontVariantNumeric: 'tabular-nums', whiteSpace: 'normal', overflowWrap: 'break-word', minWidth: 0, flex: '0 1 auto' }
    : { fontWeight: strong ? 600 : 400, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flexShrink: 1, maxWidth: '60%' };
  return (
    <Tag
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: wrap ? 'wrap' : 'nowrap', padding: '9px 0', fontSize: 16,
        width: '100%', textAlign: 'left', color: T.ink, fontFamily: T.fontBody,
        background: 'none', border: 'none', cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <span style={labelStyle}>
        {label}
      </span>
      <span aria-hidden="true" style={{
        flex: wrap ? '1 1 0' : '1 1 auto', minWidth: wrap ? 0 : 12, borderBottom: '2px dotted rgba(23,54,42,0.22)',
        transform: 'translateY(-4px)',
      }} />
      <span style={valueStyle}>
        {value}
        {unit ? <span style={{ color: T.inkMute, fontSize: 15, fontWeight: 400 }}> {unit}</span> : null}
      </span>
      {right}
    </Tag>
  );
}
