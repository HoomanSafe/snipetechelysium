import React, { useMemo, useRef, useState } from 'react';
import {
  MarketPairItem,
  ProtocolContractsConfig,
  SiteSocialConfig,
  SNIPETECH_LOGO_URL,
} from '../config/elysiumConfig';

export type SnipeRoute =
  | { page: 'screener'; q?: string }
  | { page: 'sniper'; ca?: string }
  | { page: 'bridge' }
  | { page: 'staking' }
  | { page: 'token'; address: string };

interface TopBarProps {
  route: SnipeRoute;
  tokens: MarketPairItem[];
  contracts: ProtocolContractsConfig;
  socials: SiteSocialConfig;
  walletAddress: string | null;
  tradingWalletAddress: string | null;
  onNavigate: (hash: string) => void;
  onCopy: (text: string, label?: string) => void;
  onOpenWallet: (tab?: 'tw' | 'ext' | 'config') => void;
}

export function formatUsdCompact(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export const TopBar: React.FC<TopBarProps> = ({
  route,
  tokens,
  contracts,
  socials,
  walletAddress,
  tradingWalletAddress,
  onNavigate,
  onCopy,
  onOpenWallet,
}) => {
  const [query, setQuery] = useState('');
  const [openSuggest, setOpenSuggest] = useState(false);
  const [copiedCa, setCopiedCa] = useState(false);
  const searchRef = useRef<HTMLDivElement | null>(null);

  const navKey = route.page === 'token' ? 'screener' : route.page;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return tokens
      .filter(
        (t) =>
          t.symbol.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.address.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, tokens]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpenSuggest(false);
    } else if (e.key === 'Enter') {
      const q = query.trim();
      setOpenSuggest(false);
      if (/^0x[0-9a-fA-F]{40}$/.test(q)) {
        onNavigate(`#/token/${q.toLowerCase()}`);
      } else {
        onNavigate(q ? `#/?q=${encodeURIComponent(q)}` : '#/');
      }
    }
  };

  const activeWallet = walletAddress || tradingWalletAddress;

  return (
    <header className="top">
      <a
        className="brand"
        href="#/"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('#/');
        }}
        aria-label="SNIPETECH home"
      >
        <img src={SNIPETECH_LOGO_URL} alt="SNIPETECH logo" width={34} height={34} />
        <span>
          <b>SNIPE</b>
          <i>TECH</i>
        </span>
      </a>

      <nav className="mainnav" aria-label="Main">
        <button
          type="button"
          className={navKey === 'sniper' ? 'on' : ''}
          aria-current={navKey === 'sniper' ? 'page' : undefined}
          onClick={() => onNavigate('#/sniper')}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
          <span>Sniper</span>
        </button>

        <button
          type="button"
          className={navKey === 'screener' ? 'on' : ''}
          aria-current={navKey === 'screener' ? 'page' : undefined}
          onClick={() => onNavigate('#/')}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 19h16M7 15l4-5 3 3 5-7" />
          </svg>
          <span>Screener</span>
        </button>

        <button
          type="button"
          className={navKey === 'bridge' ? 'on' : ''}
          aria-current={navKey === 'bridge' ? 'page' : undefined}
          onClick={() => onNavigate('#/bridge')}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M3 17h18M5 17v-4a7 7 0 0 1 14 0v4M9 17v-3M15 17v-3" />
          </svg>
          <span>Bridge</span>
        </button>

        <button
          type="button"
          className={navKey === 'staking' ? 'on' : ''}
          aria-current={navKey === 'staking' ? 'page' : undefined}
          onClick={() => onNavigate('#/staking')}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <ellipse cx="12" cy="6" rx="7" ry="3" />
            <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
          </svg>
          <span>Staking</span>
        </button>
      </nav>

      {/* Search */}
      <div className="search" ref={searchRef}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          id="q"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpenSuggest(Boolean(e.target.value.trim()));
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (query.trim()) setOpenSuggest(true);
          }}
          onBlur={() => setTimeout(() => setOpenSuggest(false), 180)}
          placeholder="Search name, symbol or 0x address"
          autoComplete="off"
          spellCheck={false}
          aria-label="Search tokens"
        />

        {openSuggest && query.trim() && (
          <div className="suggest">
            {matches.length > 0 ? (
              <>
                {matches.map((t) => (
                  <button
                    key={t.address}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setOpenSuggest(false);
                      onNavigate(`#/token/${t.address}`);
                    }}
                  >
                    <span
                      className="tlogo"
                      style={{ width: 24, height: 24, ['--h' as string]: '75' }}
                    >
                      <span className="ph">{t.symbol.slice(0, 2)}</span>
                    </span>
                    <span>
                      <b>{t.symbol}</b> <span className="muted">{t.name}</span>
                    </span>
                    <span className="ver v1">{t.quote}</span>
                    <span className="mono">{formatUsdCompact(t.marketCapUsd)}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="all"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setOpenSuggest(false);
                    onNavigate(`#/?q=${encodeURIComponent(query.trim())}`);
                  }}
                >
                  See all results for “{query.trim()}” →
                </button>
              </>
            ) : (
              <div className="none">No Elysium token matches “{query.trim()}”.</div>
            )}
          </div>
        )}
      </div>

      {/* Flagship CA Pill + Buy on MontraMarkets */}
      <div className="tokcta">
        <span className="ca-pill" title={`SNIPETECH contract address: ${contracts.snipetechToken}`}>
          <button
            type="button"
            className="ca-jump"
            onClick={() => onNavigate(`#/token/${contracts.snipetechToken}`)}
          >
            <span className="ca-l">$SNIPETECH</span>
            <span className="mono">{shortAddr(contracts.snipetechToken)}</span>
          </button>
          <button
            type="button"
            className="ca-cp"
            aria-label="Copy contract address"
            onClick={() => {
              onCopy(contracts.snipetechToken, 'SNIPETECH CA copied');
              setCopiedCa(true);
              setTimeout(() => setCopiedCa(false), 1500);
            }}
          >
            <span>{copiedCa ? 'Copied' : 'Copy CA'}</span>
          </button>
        </span>
        <a
          className="buy-btn"
          href={socials.montraMarketLaunchUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Buy $SNIPETECH
        </a>
      </div>

      {/* Right Zone: Elysium Chain Pill, X, Telegram, Wallet */}
      <div className="top-right">
        <button
          type="button"
          className="chain-pill"
          title="Elysium Chain (Chain ID 99901) · Click to configure"
          onClick={() => onOpenWallet('config')}
        >
          <i className="dot" />
          <span>Elysium Chain</span>
        </button>

        <a
          className="x-link"
          href={socials.xUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`SNIPETECH on X (@${socials.xHandle})`}
          title={`@${socials.xHandle} on X`}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="currentColor">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>

        <a
          className="x-link"
          href={socials.telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`SNIPETECH on Telegram (${socials.telegramHandle})`}
          title={`Telegram: ${socials.telegramHandle}`}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="currentColor">
            <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
          </svg>
        </a>

        <button
          type="button"
          className={`wbtn sm ${activeWallet ? 'on' : ''}`}
          onClick={() => onOpenWallet()}
        >
          {activeWallet ? (
            <>
              <span className="dot" />
              <span className="mono">{shortAddr(activeWallet)}</span>
            </>
          ) : (
            'Wallet'
          )}
        </button>
      </div>
    </header>
  );
};
