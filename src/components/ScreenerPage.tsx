import React, { useEffect, useMemo, useState } from 'react';
import {
  MarketPairItem,
  SiteSocialConfig,
  SNIPETECH_LOGO_URL,
} from '../config/elysiumConfig';
import { formatUsdCompact } from './TopBar';

interface ScreenerPageProps {
  tokens: MarketPairItem[];
  searchQuery: string;
  socials: SiteSocialConfig;
  onNavigate: (hash: string) => void;
  onRefresh: () => void;
}

type TabKey = 'top' | 'trending' | 'new' | 'gainers' | 'montra' | 'official';
type PairFilter = 'all' | 'hype' | 'snipetech';
type SortKey =
  | 'rank'
  | 'priceUsd'
  | 'createdAtSec'
  | 'txns24h'
  | 'volume24hUsd'
  | 'ch5m'
  | 'ch1h'
  | 'ch6h'
  | 'ch24h'
  | 'liquidityUsd'
  | 'marketCapUsd';

function formatPriceUsd(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n < 0.0001) return `$${n.toFixed(6)}`;
  if (n < 0.01) return `$${n.toFixed(5)}`;
  if (n < 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}

function formatChange(v: number): { text: string; cls: string } {
  if (!Number.isFinite(v)) return { text: '0.0%', cls: 'flat' };
  if (v > 0) return { text: `+${v.toFixed(1)}%`, cls: 'up' };
  if (v < 0) return { text: `${v.toFixed(1)}%`, cls: 'down' };
  return { text: '0.0%', cls: 'flat' };
}

export const ScreenerPage: React.FC<ScreenerPageProps> = ({
  tokens,
  searchQuery,
  socials,
  onNavigate,
  onRefresh,
}) => {
  const [tab, setTab] = useState<TabKey>('top');
  const [pairFilter, setPairFilter] = useState<PairFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [liveOn, setLiveOn] = useState(true);
  const [countdown, setCountdown] = useState(20);

  useEffect(() => {
    if (!liveOn) return;
    const id = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          onRefresh();
          return 20;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [liveOn, onRefresh]);

  const nowSec = Math.floor(Date.now() / 1000);
  const launched24h = tokens.filter((t) => t.createdAtSec > nowSec - 86400).length;
  const lockedCount = tokens.filter((t) => t.graduated).length;
  const latest = tokens.slice().sort((a, b) => b.createdAtSec - a.createdAtSec)[0];

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      if (sortDir === -1) setSortDir(1);
      else setSortBy(null);
    } else {
      setSortBy(key);
      setSortDir(-1);
    }
  };

  const filtered = useMemo(() => {
    let list = tokens.slice();

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.symbol.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.address.toLowerCase().includes(q)
      );
    }

    if (pairFilter === 'hype') list = list.filter((t) => t.quote === 'HYPE');
    if (pairFilter === 'snipetech') list = list.filter((t) => t.quote === 'SNIPETECH' || t.symbol === 'SNIPETECH');

    if (tab === 'montra') list = list.filter((t) => t.venue === 'MontraMarkets v4');
    if (tab === 'official') list = list.filter((t) => t.official);

    if (sortBy) {
      list.sort((a, b) => {
        const av = Number((a as unknown as Record<string, unknown>)[sortBy] ?? 0);
        const bv = Number((b as unknown as Record<string, unknown>)[sortBy] ?? 0);
        return (av - bv) * sortDir;
      });
    } else {
      if (tab === 'top') list.sort((a, b) => b.marketCapUsd - a.marketCapUsd);
      else if (tab === 'trending') list.sort((a, b) => b.volume24hUsd - a.volume24hUsd);
      else if (tab === 'new') list.sort((a, b) => b.createdAtSec - a.createdAtSec);
      else if (tab === 'gainers') list.sort((a, b) => b.ch24h - a.ch24h);
    }

    return list;
  }, [tokens, searchQuery, pairFilter, tab, sortBy, sortDir]);

  return (
    <>
      {/* 1:1 SNIPETECH SNIPER CTA BANNER */}
      <button
        type="button"
        className="snip-cta"
        onClick={() => onNavigate('#/sniper')}
      >
        <span className="snip-cta-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
        </span>
        <div className="snip-cta-copy">
          <b>SNIPETECH Sniper</b>
          <span>Paste a CA, buy in one click, sell by percent on Elysium Chain.</span>
        </div>
        <span className="snip-cta-btn">Open Sniper</span>
      </button>

      {/* HERO + 4 STATS */}
      <section className="hero">
        <div>
          <h1>
            <img
              src={SNIPETECH_LOGO_URL}
              alt="SNIPETECH logo"
              width={28}
              height={28}
              style={{ borderRadius: 7 }}
            />
            <span>SNIPETECH</span>
          </h1>
          <p>
            Tokens launched on{' '}
            <a href={socials.montraMarketLaunchUrl} target="_blank" rel="noopener noreferrer">
              MontraMarkets
            </a>{' '}
            on Elysium Chain (HYPE): live prices, market cap, volume, trades and charts.
          </p>
        </div>

        <div className="stats">
          <div className="stat">
            <span>Tokens tracked</span>
            <b>{tokens.length}</b>
          </div>
          <div className="stat">
            <span>Launched 24h</span>
            <b>{launched24h}</b>
          </div>
          <div className="stat">
            <span>Liquidity locked</span>
            <b>{lockedCount}</b>
          </div>
          <div className="stat">
            <span>Latest launch</span>
            <b>
              {latest ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate(`#/token/${latest.address}`)}
                  >
                    {latest.symbol}
                  </button>{' '}
                  · {latest.ageLabel} ago
                </>
              ) : (
                '—'
              )}
            </b>
          </div>
        </div>
      </section>

      {/* TOOLBAR */}
      <div className="toolbar">
        <nav className="tabs" aria-label="Token feeds">
          {(
            [
              ['top', 'Top'],
              ['trending', 'Trending'],
              ['new', 'New'],
              ['gainers', 'Gainers'],
              ['montra', 'MontraMarkets v4'],
              ['official', 'Official'],
            ] as [TabKey, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'on' : ''}
              onClick={() => {
                setTab(id);
                setSortBy(null);
              }}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="tools">
          <div className="seg" title="Quote asset of the token's pool">
            {(
              [
                ['all', 'All'],
                ['hype', 'HYPE'],
                ['snipetech', 'SNIPETECH'],
              ] as [PairFilter, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={pairFilter === k ? 'on' : ''}
                onClick={() => setPairFilter(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`live ${liveOn ? 'on' : ''}`}
            title="Auto-refresh every 20s"
            onClick={() => setLiveOn((v) => !v)}
          >
            <i />
            Live <span>{liveOn ? `${countdown}s` : 'paused'}</span>
          </button>
        </div>
      </div>

      {searchQuery.trim() && (
        <div className="qbar">
          <span>
            Results for “<b>{searchQuery}</b>”
          </span>
          <button type="button" onClick={() => onNavigate('#/')}>
            clear ✕
          </button>
        </div>
      )}

      {/* SCREENER TABLE */}
      <div className="tblwrap">
        <table className="tbl">
          <thead>
            <tr>
              <th className="c-rank">#</th>
              <th className="c-token">Token</th>
              <th
                className={`num sortable ${sortBy === 'priceUsd' ? 'on' : ''}`}
                onClick={() => handleSort('priceUsd')}
              >
                Price {sortBy === 'priceUsd' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num hide-sm sortable ${sortBy === 'createdAtSec' ? 'on' : ''}`}
                onClick={() => handleSort('createdAtSec')}
              >
                Age {sortBy === 'createdAtSec' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num hide-md sortable ${sortBy === 'txns24h' ? 'on' : ''}`}
                onClick={() => handleSort('txns24h')}
              >
                Txns {sortBy === 'txns24h' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num sortable ${sortBy === 'volume24hUsd' ? 'on' : ''}`}
                onClick={() => handleSort('volume24hUsd')}
              >
                Volume {sortBy === 'volume24hUsd' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num hide-md sortable ${sortBy === 'ch5m' ? 'on' : ''}`}
                onClick={() => handleSort('ch5m')}
              >
                5M {sortBy === 'ch5m' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num sortable ${sortBy === 'ch1h' ? 'on' : ''}`}
                onClick={() => handleSort('ch1h')}
              >
                1H {sortBy === 'ch1h' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num hide-md sortable ${sortBy === 'ch6h' ? 'on' : ''}`}
                onClick={() => handleSort('ch6h')}
              >
                6H {sortBy === 'ch6h' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num sortable ${sortBy === 'ch24h' ? 'on' : ''}`}
                onClick={() => handleSort('ch24h')}
              >
                24H {sortBy === 'ch24h' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num sortable ${sortBy === 'liquidityUsd' ? 'on' : ''}`}
                onClick={() => handleSort('liquidityUsd')}
              >
                Liquidity {sortBy === 'liquidityUsd' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th
                className={`num sortable ${sortBy === 'marketCapUsd' ? 'on' : ''}`}
                onClick={() => handleSort('marketCapUsd')}
              >
                MCap {sortBy === 'marketCapUsd' ? (sortDir < 0 ? '↓' : '↑') : ''}
              </th>
              <th className="c-status">Pool</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={13} className="empty">
                  No Elysium tokens match.
                </td>
              </tr>
            ) : (
              filtered.map((t, idx) => {
                const c5 = formatChange(t.ch5m);
                const c1 = formatChange(t.ch1h);
                const c6 = formatChange(t.ch6h);
                const c24 = formatChange(t.ch24h);
                return (
                  <tr
                    key={t.address}
                    tabIndex={0}
                    onClick={() => onNavigate(`#/token/${t.address}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onNavigate(`#/token/${t.address}`);
                    }}
                  >
                    <td className="c-rank mono">{idx + 1}</td>
                    <td className="c-token">
                      <div className="tok">
                        <span className="tlogo" style={{ width: 30, height: 30 }}>
                          {t.symbol === 'SNIPETECH' ? (
                            <img src={SNIPETECH_LOGO_URL} alt={t.symbol} />
                          ) : (
                            <span className="ph">{t.symbol.slice(0, 2)}</span>
                          )}
                        </span>
                        <span className="tn">
                          <span className="l1">
                            <b>{t.symbol}</b>
                            <span className={`ver ${t.quote === 'HYPE' ? 'v1' : 'v2'}`}>
                              {t.quote}
                            </span>
                            {t.official && <span className="tag off">official</span>}
                          </span>
                          <span className="l2">{t.name}</span>
                        </span>
                      </div>
                    </td>
                    <td className="num mono">{formatPriceUsd(t.priceUsd)}</td>
                    <td className="num hide-sm mono">{t.ageLabel}</td>
                    <td className="num hide-md mono">{t.txns24h.toLocaleString()}</td>
                    <td className="num mono">{formatUsdCompact(t.volume24hUsd)}</td>
                    <td className={`num hide-md mono ${c5.cls}`}>{c5.text}</td>
                    <td className={`num mono ${c1.cls}`}>{c1.text}</td>
                    <td className={`num hide-md mono ${c6.cls}`}>{c6.text}</td>
                    <td className={`num mono ${c24.cls}`}>{c24.text}</td>
                    <td className="num mono">{formatUsdCompact(t.liquidityUsd)}</td>
                    <td className="num mono">{formatUsdCompact(t.marketCapUsd)}</td>
                    <td className="c-status">
                      <span className="tag grad">Uniswap v4 · Locked</span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="below">
        <span className="muted">
          Showing {filtered.length} of {tokens.length} Elysium pairs
        </span>
      </div>
    </>
  );
};
