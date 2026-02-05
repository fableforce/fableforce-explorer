import { useEffect, useCallback, useRef, useState } from 'react';
import {
  CheckCircle,
  XCircle,
  LinkSimple,
  CaretDown,
  ArrowSquareOut,
  Copy,
  Check,
  CircleNotch,
  Minus,
} from '@phosphor-icons/react';
import { useSeoStore } from '../../stores/seoStore';
import type { LinksFilter, LinkInfo } from '../../stores/seoStore';
import { extractLinks, checkLinksStatus, openLinksInTabs } from './linksHelpers';

const FILTER_OPTIONS: { value: LinksFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'internal', label: 'Internal' },
  { value: 'external', label: 'External' },
  { value: 'nofollow', label: 'No Follow' },
];

function StatusIcon({ code }: { code: number | null }) {
  if (code === null) {
    return <CircleNotch weight="bold" size={18} className="links-status-icon checking" />;
  }
  if (code >= 200 && code < 400) {
    return <CheckCircle weight="fill" size={18} className="links-status-icon ok" />;
  }
  if (code === 0) {
    return <Minus weight="bold" size={18} className="links-status-icon unreachable" />;
  }
  return <XCircle weight="fill" size={18} className="links-status-icon error" />;
}

function StatusBadge({ code }: { code: number | null }) {
  if (code === null) {
    return <span className="links-status-badge checking">...</span>;
  }
  if (code === 0) {
    return <span className="links-status-badge unreachable">ERR</span>;
  }
  const cls = code >= 200 && code < 400 ? 'ok' : code >= 400 ? 'error' : 'warning';
  return <span className={`links-status-badge ${cls}`}>{code}</span>;
}

function LinkRow({ link }: { link: LinkInfo }) {
  const [copied, setCopied] = useState(false);

  const copyUrl = () => {
    navigator.clipboard.writeText(link.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  return (
    <div className="links-row">
      <StatusIcon code={link.statusCode} />
      <div className="links-row-content">
        {link.text && <div className="links-row-text">{link.text}</div>}
        <div className="links-row-href">{link.href}</div>
      </div>
      <div className="links-row-actions">
        <button
          className={`seo-copy-btn links-action-btn ${copied ? 'copied' : ''}`}
          title={copied ? 'Copied!' : 'Copy URL'}
          onClick={(e) => { e.stopPropagation(); copyUrl(); }}
        >
          {copied ? <Check weight="bold" size={12} /> : <Copy weight="bold" size={12} />}
        </button>
        <a
          className="seo-copy-btn links-action-btn"
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          title="Open in new tab"
          onClick={(e) => e.stopPropagation()}
        >
          <ArrowSquareOut weight="bold" size={12} />
        </a>
      </div>
      <StatusBadge code={link.statusCode} />
    </div>
  );
}

export default function LinksPanel() {
  const links = useSeoStore((s) => s.links);
  const linksFilter = useSeoStore((s) => s.linksFilter);
  const linksChecking = useSeoStore((s) => s.linksChecking);
  const setLinks = useSeoStore((s) => s.setLinks);
  const setLinksFilter = useSeoStore((s) => s.setLinksFilter);
  const setLinksChecking = useSeoStore((s) => s.setLinksChecking);
  const updateLinkStatus = useSeoStore((s) => s.updateLinkStatus);

  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const extracted = useRef(false);

  // Extract links on mount
  useEffect(() => {
    if (extracted.current) return;
    extracted.current = true;

    const data = extractLinks();
    setLinks(data);

    // Check status
    if (data.length > 0) {
      setLinksChecking(true);
      const hrefs = data.map((l) => l.href);
      checkLinksStatus(
        hrefs,
        (href, code) => updateLinkStatus(href, code),
        () => setLinksChecking(false),
      );
    }
  }, [setLinks, setLinksChecking, updateLinkStatus]);

  // Close filter dropdown on outside click
  useEffect(() => {
    if (!filterOpen) return;
    const handle = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [filterOpen]);

  const counts = {
    internal: links.filter((l) => l.category === 'internal').length,
    external: links.filter((l) => l.category === 'external').length,
    nofollow: links.filter((l) => l.isNoFollow).length,
  };

  const filtered = linksFilter === 'all'
    ? links
    : linksFilter === 'nofollow'
      ? links.filter((l) => l.isNoFollow)
      : links.filter((l) => l.category === linksFilter);

  const currentFilterLabel = FILTER_OPTIONS.find((o) => o.value === linksFilter)?.label || 'All';

  const handleOpenAll = useCallback(() => {
    const hrefs = filtered.map((l) => l.href);
    if (hrefs.length > 0) openLinksInTabs(hrefs);
  }, [filtered]);

  const domain = window.location.hostname;

  return (
    <div className="links-panel">
      <div className="links-domain">{domain}</div>

      {/* Stats bar */}
      <div className="links-stats">
        <button
          className={`links-stat ${linksFilter === 'internal' ? 'active' : ''}`}
          onClick={() => setLinksFilter(linksFilter === 'internal' ? 'all' : 'internal')}
        >
          <span className="links-stat-label">Internal</span>
          <span className="links-stat-count">{counts.internal}</span>
        </button>
        <button
          className={`links-stat ${linksFilter === 'external' ? 'active' : ''}`}
          onClick={() => setLinksFilter(linksFilter === 'external' ? 'all' : 'external')}
        >
          <span className="links-stat-label">External</span>
          <span className="links-stat-count">{counts.external}</span>
        </button>
        <button
          className={`links-stat ${linksFilter === 'nofollow' ? 'active' : ''}`}
          onClick={() => setLinksFilter(linksFilter === 'nofollow' ? 'all' : 'nofollow')}
        >
          <span className="links-stat-label">No Follow</span>
          <span className="links-stat-count">{counts.nofollow}</span>
        </button>
      </div>

      {/* Toolbar: filter + open all */}
      <div className="links-toolbar">
        <button
          className="links-open-all-btn"
          onClick={handleOpenAll}
          disabled={filtered.length === 0}
          title={`Open ${filtered.length} links in new tabs`}
        >
          <ArrowSquareOut weight="bold" size={13} />
          Open All ({filtered.length})
        </button>

        <div className="links-filter" ref={filterRef}>
          <button
            className="links-filter-btn"
            onClick={() => setFilterOpen(!filterOpen)}
          >
            <LinkSimple weight="bold" size={14} />
            {currentFilterLabel}
            <CaretDown weight="bold" size={12} className={filterOpen ? 'rotated' : ''} />
          </button>
          {filterOpen && (
            <div className="links-filter-dropdown">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  className={`links-filter-option ${linksFilter === opt.value ? 'active' : ''}`}
                  onClick={() => {
                    setLinksFilter(opt.value);
                    setFilterOpen(false);
                  }}
                >
                  {opt.label}
                  {opt.value !== 'all' && (
                    <span className="links-filter-option-count">
                      {opt.value === 'nofollow' ? counts.nofollow : counts[opt.value]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Link list */}
      <div className="links-list">
        {linksChecking && links.length === 0 && (
          <div className="links-empty">Scanning page for links...</div>
        )}
        {!linksChecking && filtered.length === 0 && (
          <div className="links-empty">No links found</div>
        )}
        {filtered.map((link) => (
          <LinkRow key={link.href} link={link} />
        ))}
      </div>
    </div>
  );
}
