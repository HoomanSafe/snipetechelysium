import React, { useEffect, useMemo, useState } from 'react';
import {
  ELYSIUM_NETWORKS,
  MarketPairItem,
  SNIPETECH_LOGO_URL,
} from '../config/elysiumConfig';
import { WalletTxLog } from '../hooks/useElysiumWallet';
import { formatUsdCompact, shortAddr } from './TopBar';

interface SniperPageProps {
  initialCa?: string;
  tokens: MarketPairItem[];
  walletAddress: string | null;
  hypeBalance: string;
  tokenBalance: string;
  txPending: boolean;
  txLogs: WalletTxLog[];
  onOpenWallet: () => void;
  onCopy: (text: string, label?: string) => void;
  onExecuteSwap: (params: {
    side: 'BUY' | 'SELL';
    tokenAddress: string;
    tokenSymbol: string;
    amountIn: string;
    minOut: string;
    antiMev: boolean;
  }) => Promise<{ ok: boolean; hash?: string; error?: string }>;
}

export const SniperPage: React.FC<SniperPageProps> = ({
  initialCa,
  tokens,
  walletAddress,
  hypeBalance,
  tokenBalance,
  txPending,
  txLogs,
  onOpenWallet,
  onCopy,
  onExecuteSwap,
}) => {
  const [caInput, setCaInput] = useState(initialCa || tokens[0]?.address || '');
  const [loadedCa, setLoadedCa] = useState(initialCa || tokens[0]?.address || '');
  const [presets, setPresets] = useState<string[]>(['0.1', '0.5', '1', '5']);
  const [editingPresets, setEditingPresets] = useState(false);
  const [customBuyHype, setCustomBuyHype] = useState('');
  const [slippage, setSlippage] = useState<number>(3);
  const [antiMev, setAntiMev] = useState(true);
  const [lastMsg, setLastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialCa) {
      setCaInput(initialCa);
      setLoadedCa(initialCa);
    }
  }, [initialCa]);

  const token: MarketPairItem = useMemo(() => {
    const found = tokens.find((t) => t.address.toLowerCase() === loadedCa.toLowerCase());
    if (found) return found;
    return {
      ...tokens[0],
      address: loadedCa || tokens[0].address,
      symbol: 'CUSTOM',
      name: 'Elysium Custom Token',
    };
  }, [tokens, loadedCa]);

  const handleLoadCa = (e: React.FormEvent) => {
    e.preventDefault();
    if (caInput.trim()) setLoadedCa(caInput.trim());
  };

  const handleQuickBuy = async (hypeAmt: string) => {
    setLastMsg(null);
    if (!walletAddress) {
      onOpenWallet();
      return;
    }
    const amtNum = Number(hypeAmt) || 0;
    if (amtNum <= 0) return;
    const minOut = ((amtNum / token.priceQuote) * (1 - slippage / 100)).toFixed(4);
    const res = await onExecuteSwap({
      side: 'BUY',
      tokenAddress: token.address,
      tokenSymbol: token.symbol,
      amountIn: hypeAmt,
      minOut,
      antiMev,
    });
    if (res.ok) setLastMsg(`Sniped ${hypeAmt} HYPE → ${token.symbol}`);
  };

  const handleQuickSell = async (pct: number) => {
    setLastMsg(null);
    if (!walletAddress) {
      onOpenWallet();
      return;
    }
    const bal = parseFloat(tokenBalance.replace(/,/g, '')) || 0;
    const sellAmt = ((bal * pct) / 100).toFixed(4);
    const minOut = ((Number(sellAmt) * token.priceQuote) * (1 - slippage / 100)).toFixed(6);
    const res = await onExecuteSwap({
      side: 'SELL',
      tokenAddress: token.address,
      tokenSymbol: token.symbol,
      amountIn: sellAmt,
      minOut,
      antiMev,
    });
    if (res.ok) setLastMsg(`Sold ${pct}% ${token.symbol} → HYPE`);
  };

  return (
    <section className="sniper-pg">
      <div className="sk-head">
        <div>
          <span className="sk-icon" aria-hidden="true">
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
          <h1>SNIPETECH Sniper</h1>
          <p className="muted">
            Paste a MontraMarkets or Elysium CA, buy in one click with HYPE, sell by percent.
          </p>
        </div>
        <button
          type="button"
          className={`wbtn ${walletAddress ? 'on' : ''}`}
          onClick={onOpenWallet}
        >
          {walletAddress ? (
            <>
              <span className="dot" />
              <span className="mono">{shortAddr(walletAddress)}</span>
            </>
          ) : (
            'Connect wallet'
          )}
        </button>
      </div>

      {/* CA PASTE INPUT */}
      <form className="sp-ca" onSubmit={handleLoadCa}>
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ color: 'var(--acc)' }}
        >
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
        <input
          type="text"
          value={caInput}
          onChange={(e) => setCaInput(e.target.value)}
          placeholder="Paste Elysium token contract address (0x…)"
          spellCheck={false}
        />
        <button
          type="button"
          className="sk-btn"
          onClick={() => {
            setCaInput(tokens[0].address);
            setLoadedCa(tokens[0].address);
          }}
        >
          $SNIPETECH
        </button>
        <button type="submit" className="sk-btn pri">
          Load
        </button>
      </form>

      {/* 2-COL SNIPER GRID */}
      <div className="sp-grid">
        {/* LEFT: TOKEN DETAILS & BALANCES */}
        <div className="card sp-tok">
          <div className="sp-th">
            <span className="tlogo" style={{ width: 44, height: 44 }}>
              {token.symbol === 'SNIPETECH' ? (
                <img src={SNIPETECH_LOGO_URL} alt={token.symbol} />
              ) : (
                <span className="ph" style={{ fontSize: 16 }}>
                  {token.symbol.slice(0, 2)}
                </span>
              )}
            </span>
            <div>
              <h2>
                {token.symbol} · {token.name}
              </h2>
              <div className="sp-sub">
                <span className="sp-tag gd">{token.venue}</span>
                <span className="mono muted">{shortAddr(token.address)}</span>
                <button type="button" className="cp" onClick={() => onCopy(token.address)}>
                  ⧉
                </button>
              </div>
            </div>
          </div>

          <div className="sp-prog">
            <div>
              <span>Pool Status</span>
              <b className="up">100% Permanent Seed Lock · 0% Tax</b>
            </div>
            <div className="pbar">
              <i style={{ width: '100%' }} />
            </div>
          </div>

          <div className="kvgrid">
            <div className="kv">
              <span>Price USD</span>
              <b>${token.priceUsd.toFixed(4)}</b>
            </div>
            <div className="kv">
              <span>Price HYPE</span>
              <b>{token.priceQuote.toFixed(5)}</b>
            </div>
            <div className="kv">
              <span>Market Cap</span>
              <b>{formatUsdCompact(token.marketCapUsd)}</b>
            </div>
            <div className="kv">
              <span>Liquidity</span>
              <b>{token.liquidityHype.toLocaleString()} HYPE</b>
            </div>
          </div>

          <div className="sp-bals">
            <div>
              <span>{token.symbol} balance</span>
              <b className="mono">{walletAddress ? tokenBalance : '—'}</b>
              <em>{walletAddress ? 'Ready to sell' : 'Connect wallet'}</em>
            </div>
            <div>
              <span>HYPE balance</span>
              <b className="mono">{walletAddress ? hypeBalance : '—'}</b>
              <em>{walletAddress ? 'Elysium Chain' : 'Set up a wallet'}</em>
            </div>
          </div>
        </div>

        {/* RIGHT: QUICK BUY / QUICK SELL / SLIPPAGE */}
        <div className="bcard sp-trade">
          <div className="brow">
            <span className="blab">Quick buy (HYPE)</span>
            <button
              type="button"
              className="sp-edit"
              onClick={() => setEditingPresets((v) => !v)}
            >
              {editingPresets ? 'Done' : 'Edit presets'}
            </button>
          </div>

          <div className="sp-quick">
            {presets.map((val, idx) =>
              editingPresets ? (
                <div key={idx} className="sp-qe">
                  <input
                    value={val}
                    inputMode="decimal"
                    onChange={(e) => {
                      const next = [...presets];
                      next[idx] = e.target.value.replace(/[^\d.]/g, '');
                      setPresets(next);
                    }}
                  />
                  <span>HYPE</span>
                </div>
              ) : (
                <button
                  key={idx}
                  type="button"
                  className="sp-qb"
                  disabled={txPending}
                  onClick={() => handleQuickBuy(val)}
                >
                  <b>{val}</b>
                  <span>HYPE</span>
                </button>
              )
            )}
          </div>

          {/* Custom Buy */}
          <div className="bbox sp-custom">
            <div className="brow">
              <span className="blab">Custom buy</span>
              <span className="sm muted mono">Anti-MEV: {antiMev ? 'ON' : 'OFF'}</span>
            </div>
            <div className="bamt">
              <input
                inputMode="decimal"
                placeholder="0.0"
                value={customBuyHype}
                onChange={(e) => setCustomBuyHype(e.target.value.replace(/[^\d.]/g, ''))}
              />
              <button
                type="button"
                className="buy-btn sp-cb"
                disabled={txPending || !(Number(customBuyHype) > 0)}
                onClick={() => handleQuickBuy(customBuyHype)}
              >
                Buy {token.symbol}
              </button>
            </div>
          </div>

          {/* Quick Sell */}
          <div className="brow" style={{ marginTop: 4 }}>
            <span className="blab">Quick sell (%)</span>
            <button
              type="button"
              className="sp-edit"
              onClick={() => setAntiMev((v) => !v)}
            >
              Toggle Anti-MEV ({antiMev ? 'Protected' : 'Standard'})
            </button>
          </div>
          <div className="sp-sells">
            {[25, 50, 75, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                className="sp-sb"
                disabled={txPending}
                onClick={() => handleQuickSell(pct)}
              >
                Sell {pct}%
              </button>
            ))}
          </div>

          {/* Slippage */}
          <div className="sp-f">
            <span className="blab">Slippage</span>
            <div className="bseg sm sp-slip">
              {[1, 3, 5, 10].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={slippage === s ? 'on' : ''}
                  onClick={() => setSlippage(s)}
                >
                  {s}%
                </button>
              ))}
              <input
                className="sp-in"
                inputMode="decimal"
                placeholder="Custom"
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (v > 0 && v <= 50) setSlippage(v);
                }}
              />
            </div>
          </div>

          {lastMsg && <div className="bdone">{lastMsg}</div>}
        </div>
      </div>

      {/* EXECUTION LOG */}
      <div className="card sp-log">
        <div className="ch">
          <b>Sniper Execution Log</b>
          <span className="muted sm">Elysium Mainnet (99901)</span>
        </div>
        {txLogs.length === 0 ? (
          <div className="empty" style={{ padding: '24px 16px' }}>
            No sniper transactions yet. Click any Quick Buy button above to execute on Elysium.
          </div>
        ) : (
          txLogs.map((log) => (
            <div key={log.id} className="sp-lr">
              <span className="mono muted">{log.timestamp}</span>
              <b>{log.action}</b>
              <span className="muted">{log.pair}</span>
              <span className="mono">{log.amount}</span>
              {log.explorerUrl ? (
                <a href={log.explorerUrl} target="_blank" rel="noopener noreferrer">
                  {ELYSIUM_NETWORKS['elysium-mainnet'].explorerUrl ? 'Explorer ↗' : log.status}
                </a>
              ) : (
                <span className="muted" style={{ marginLeft: 'auto' }}>
                  {log.status}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
};
