import { useEffect, useState, useCallback } from 'react';
import { Copy, Check } from '@phosphor-icons/react';
import { useSeoStore } from '../../stores/seoStore';
import { extractMetaData } from './seoHelpers';

function useCopyFeedback() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copy = useCallback((id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    }).catch(() => {});
  }, []);

  return { copiedId, copy };
}

function formatSection(label: string, rows: { label: string; value: string | null }[]): string {
  const lines = rows
    .map((r) => `${r.label}: ${r.value ?? '(not found)'}`)
    .join('\n');
  return `[${label}]\n${lines}`;
}

interface CopyBtnProps {
  id: string;
  text: string;
  copiedId: string | null;
  onCopy: (id: string, text: string) => void;
  size?: number;
}

function CopyBtn({ id, text, copiedId, onCopy, size = 12 }: CopyBtnProps) {
  const isCopied = copiedId === id;
  const Icon = isCopied ? Check : Copy;

  return (
    <button
      className={`seo-copy-btn ${isCopied ? 'copied' : ''}`}
      title={isCopied ? 'Copied!' : 'Copy'}
      onClick={(e) => {
        e.stopPropagation();
        onCopy(id, text);
      }}
    >
      <Icon weight="bold" size={size} />
    </button>
  );
}

interface MetaRowProps {
  label: string;
  value: string | null;
  charCount?: { current: number; max: number };
  rowId: string;
  copiedId: string | null;
  onCopy: (id: string, text: string) => void;
}

function MetaRow({ label, value, charCount, rowId, copiedId, onCopy }: MetaRowProps) {
  const hasValue = value !== null && value !== '';

  return (
    <div className="seo-meta-row">
      <div className="seo-meta-label">
        {label}
        {charCount && hasValue && (
          <span className={`seo-meta-count ${charCount.current > charCount.max ? 'over' : ''}`}>
            {charCount.current} / {charCount.max}
          </span>
        )}
        {hasValue && (
          <CopyBtn
            id={rowId}
            text={`${label}: ${value}`}
            copiedId={copiedId}
            onCopy={onCopy}
          />
        )}
      </div>
      <div className={`seo-meta-value ${!hasValue ? 'missing' : ''}`}>
        {hasValue ? value : `Can't find ${label}`}
      </div>
    </div>
  );
}

interface SectionData {
  label: string;
  rows: { label: string; value: string | null }[];
}

interface MetaSectionProps {
  section: SectionData;
  sectionId: string;
  copiedId: string | null;
  onCopy: (id: string, text: string) => void;
  charCounts?: Record<string, { current: number; max: number }>;
}

function MetaSection({ section, sectionId, copiedId, onCopy, charCounts }: MetaSectionProps) {
  const sectionText = formatSection(section.label, section.rows);

  return (
    <div className="seo-meta-section">
      <div className="seo-meta-section-header">
        <span>{section.label}</span>
        <CopyBtn
          id={sectionId}
          text={sectionText}
          copiedId={copiedId}
          onCopy={onCopy}
        />
      </div>
      {section.rows.map((row) => {
        const rowId = `${sectionId}-${row.label}`;
        return (
          <MetaRow
            key={rowId}
            label={row.label}
            value={row.value}
            charCount={charCounts?.[row.label]}
            rowId={rowId}
            copiedId={copiedId}
            onCopy={onCopy}
          />
        );
      })}
    </div>
  );
}

export default function MetaPanel() {
  const metaData = useSeoStore((s) => s.metaData);
  const setMetaData = useSeoStore((s) => s.setMetaData);
  const { copiedId, copy } = useCopyFeedback();

  useEffect(() => {
    const data = extractMetaData();
    setMetaData(data);
  }, [setMetaData]);

  const sections: (SectionData & { id: string; charCounts?: Record<string, { current: number; max: number }> })[] = [
    {
      id: 'general',
      label: 'General',
      rows: [
        { label: 'Charset', value: metaData.charset },
        { label: 'Title', value: metaData.title },
        { label: 'Description', value: metaData.description },
        { label: 'Keywords', value: metaData.keywords },
        { label: 'HTML Lang', value: metaData.htmlLang },
      ],
      charCounts: {
        ...(metaData.title ? { Title: { current: metaData.title.length, max: 60 } } : {}),
        ...(metaData.description ? { Description: { current: metaData.description.length, max: 160 } } : {}),
      },
    },
    {
      id: 'search-engine',
      label: 'Search Engine',
      rows: [
        { label: 'SERP URL Preview', value: metaData.serpUrl },
        { label: 'Canonical Tag', value: metaData.canonical },
        { label: 'Robots', value: metaData.robots },
        { label: 'Viewport', value: metaData.viewport },
      ],
    },
    {
      id: 'open-graph',
      label: 'Open Graph',
      rows: [
        { label: 'OG Title', value: metaData.ogTitle },
        { label: 'OG Description', value: metaData.ogDescription },
        { label: 'OG Image', value: metaData.ogImage },
      ],
    },
    {
      id: 'twitter-card',
      label: 'Twitter Card',
      rows: [
        { label: 'Twitter Card', value: metaData.twitterCard },
        { label: 'Twitter Title', value: metaData.twitterTitle },
        { label: 'Twitter Description', value: metaData.twitterDescription },
        { label: 'Twitter Image', value: metaData.twitterImage },
        { label: 'Twitter Site', value: metaData.twitterSite },
        { label: 'Twitter Creator', value: metaData.twitterCreator },
        { label: 'Twitter URL', value: metaData.twitterUrl },
        { label: 'Twitter Domain', value: metaData.twitterDomain },
      ],
    },
  ];

  const allText = sections.map((s) => formatSection(s.label, s.rows)).join('\n\n');

  return (
    <div className="seo-meta-panel">
      <button
        className={`seo-copy-all-btn ${copiedId === 'all' ? 'copied' : ''}`}
        onClick={() => copy('all', allText)}
      >
        {copiedId === 'all' ? (
          <Check weight="bold" size={13} />
        ) : (
          <Copy weight="bold" size={13} />
        )}
        {copiedId === 'all' ? 'Copied!' : 'Copy All'}
      </button>

      {sections.map((section) => (
        <MetaSection
          key={section.id}
          section={section}
          sectionId={section.id}
          copiedId={copiedId}
          onCopy={copy}
          charCounts={section.charCounts}
        />
      ))}
    </div>
  );
}
