import { useEffect, useRef, useState, useCallback } from 'react';
import { Copy, Check, Warning } from '@phosphor-icons/react';
import { useSeoStore } from '../../stores/seoStore';
import { extractHeaders } from './seoHelpers';

const LEVEL_COLORS: Record<number, string> = {
  1: '#60a5fa',
  2: '#a78bfa',
  3: '#34d399',
  4: '#fbbf24',
  5: '#fb923c',
  6: '#f87171',
};

export default function HeadersPanel() {
  const headers = useSeoStore((s) => s.headers);
  const headerWarnings = useSeoStore((s) => s.headerWarnings);
  const setHeaders = useSeoStore((s) => s.setHeaders);
  const setHeaderWarnings = useSeoStore((s) => s.setHeaderWarnings);
  const extracted = useRef(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (extracted.current) return;
    extracted.current = true;

    const { headers: h, warnings: w } = extractHeaders();
    setHeaders(h);
    setHeaderWarnings(w);
  }, [setHeaders, setHeaderWarnings]);

  // Count per level
  const counts: Record<number, number> = {};
  for (const h of headers) {
    counts[h.level] = (counts[h.level] || 0) + 1;
  }
  const activeLevels = [1, 2, 3, 4, 5, 6].filter((l) => counts[l]);

  const copyAll = useCallback(() => {
    const lines = headers.map((h) => {
      const indent = '  '.repeat(h.level - 1);
      return `${indent}h${h.level}: ${h.text}`;
    });
    const text = lines.join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  }, [headers]);

  return (
    <div className="headers-panel">
      {/* Stats bar */}
      {activeLevels.length > 0 && (
        <div className="headers-stats">
          {activeLevels.map((level) => (
            <div key={level} className="headers-stat">
              <span
                className="headers-stat-badge"
                style={{ background: LEVEL_COLORS[level] }}
              >
                H{level}
              </span>
              <span className="headers-stat-count">{counts[level]}</span>
            </div>
          ))}
        </div>
      )}

      {/* Warnings */}
      {headerWarnings.length > 0 && (
        <div className="headers-warnings">
          {headerWarnings.map((w, i) => (
            <div key={i} className="headers-warning">
              <Warning weight="fill" size={14} />
              <span>{w.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Copy all */}
      {headers.length > 0 && (
        <button
          className={`seo-copy-all-btn ${copied ? 'copied' : ''}`}
          onClick={copyAll}
        >
          {copied ? <Check weight="bold" size={13} /> : <Copy weight="bold" size={13} />}
          {copied ? 'Copied!' : 'Copy All'}
        </button>
      )}

      {/* Heading tree */}
      <div className="headers-list">
        {headers.length === 0 && (
          <div className="headers-empty">No headings found on this page</div>
        )}
        {headers.map((h, i) => (
          <div
            key={i}
            className="headers-row"
            style={{ paddingLeft: `${(h.level - 1) * 16}px` }}
          >
            <span
              className="headers-level-badge"
              style={{ background: LEVEL_COLORS[h.level] }}
            >
              h{h.level}
            </span>
            <span className="headers-row-text">{h.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
