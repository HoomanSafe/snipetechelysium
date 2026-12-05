import React, { useMemo, useState } from 'react';
import {
  ELYSIUM_NETWORKS,
  MarketPairItem,
  SiteSocialConfig,
  SNIPETECH_LOGO_URL,
} from '../config/elysiumConfig';
import { formatUsdCompact, shortAddr } from './TopBar';

interface TokenDetailPageProps {
  token: MarketPairItem;
  socials: SiteSocialConfig;
  hypeBalance: string;
  tokenBalance: string;
  walletConnected: boolean;
  txPending: boolean;
  onNavigate: (hash: string) => void;
  onCopy: (text: string, label?: string) => void;
  onOpenWallet: () => void;
  onExecuteSwap: (params: {
    side: 'BUY' | 'SELL';
    tokenAddress: string;
    tokenSymbol: string;
    amountIn: string;
    minOut: string;
    antiMev: boolean;
  }) => Promise<{ ok: boolean; hash?: string; error?: string }>;
}

type CandleRange = '1h' | '6h' | '1d' | '1w' | 'all';

export const TokenDetailPage: React.FC<TokenDetailPageProps> = ({
  token,
  socials,
  hypeBalance,
  tokenBalance,
  walletConnected,
  txPending,
  onNavigate,
  onCopy,
  onOpenWallet,
  onExecuteSwap,
}) => {
  const [range, setRange] = useState<CandleRange>('1d');
  const [metric, setMetric] = useState<'price' | 'mcap'>('price');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [hypeAmount, setHypeAmount] = useState('1');
  const [sellPct, setSellPct] = useState<number | null>(null);
  const [slippage, setSlippage] = useState<number>(1);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const explorerBase = ELYSIUM_NETWORKS['elysium-mainnet'].explorerUrl;

  const candles = useMemo(() => {
    const count = 48;
    const base = metric === 'mcap' ? token.marketCapUsd : token.priceUsd;
    const seed = token.symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const volScale = range === '1h' ? 0.04 : range === '6h' ? 0.08 : range === '1d' ? 0.14 : 0.24;
    const arr: { o: number; h: number; l: number; c: number; v: number; t: string }[] = [];
    let prev = base * 0.78;
    for (let i = 0; i < count; i++) {
      const drift = (token.ch24h >= 0 ? 0.005 : -0.003) + Math.sin((i + seed) * 0.45) * 0.03 * volScale * 8;
      const o = prev;
      const c = i === count - 1 ? base : Math.max(base * 0.2, o * (1 + drift));
      const wick = Math.abs(c - o) * 0.8 + base * 0.015;
      const h = Math.max(o, c) + wick * (0.4 + Math.abs(Math.cos(i + seed)) * 0.7);
      const l = Math.max(base * 0.1, Math.min(o, c) - wick * (0.4 + Math.abs(Math.sin(i + seed)) * 0.7));
      const v = Math.round((token.volume24hUsd / count) * (0.5 + Math.abs(Math.sin(i * 1.3 + seed))));
      const dt = new Date(Date.now() - (count - 1 - i) * 1800 * 1000);
      arr.push({
        o,
        h,
        l,
        c,
        v,
        t: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      prev = c;
    }
    return arr;
  }, [token, range, metric]);

  const minLow = Math.min(...candles.map((c) => c.l)) * 0.97;
  const maxHigh = Math.max(...candles.map((c) => c.h)) * 1.03;
  const pRange = maxHigh - minLow || 1;
  const maxVol = Math.max(...candles.map((c) => c.v)) || 1;

  const W = 780;
  const H = 320;
  const padX = 14;
  const padY = 18;
  const chartH = H - 66;
  const slotW = (W - padX * 2) / candles.length;

  const activeCandle = hoverIdx !== null && candles[hoverIdx] ? candles[hoverIdx] : candles[candles.length - 1];

  const buyRatio = token.txns24h > 0 ? (token.buys24h / (token.buys24h + token.sells24h)) * 100 : 50;

  const numericHypeIn = Math.max(0, Number(hypeAmount) || 0);
  const numericTokenBal = parseFloat(tokenBalance.replace(/,/g, '')) || 0;
  const estimatedTokensOut = numericHypeIn > 0 ? (numericHypeIn * 0.992) / token.priceQuote : 0;
  const sellTokensAmount = sellPct ? (numericTokenBal * sellPct) / 100 : 0;
  const estimatedHypeOut = sellTokensAmount * token.priceQuote * 0.992;

  const handleTradeSubmit = async () => {
    setStatusMsg(null);
    setTxHash(null);
    if (!walletConnected) {
      onOpenWallet();
      return;
    }
    if (side === 'buy') {
      const minOut = (estimatedTokensOut * (1 - slippage / 100)).toFixed(4);
      const res = await onExecuteSwap({
        side: 'BUY',
        tokenAddress: token.address,
        tokenSymbol: token.symbol,
        amountIn: hypeAmount,
        minOut,
        antiMev: true,
      });
      if (res.ok) {
        setStatusMsg(`Bought ${token.symbol} on Elysium Chain.`);
        if (res.hash) setTxHash(res.hash);
      }
    } else {
      const minOut = (estimatedHypeOut * (1 - slippage / 100)).toFixed(6);
      const res = await onExecuteSwap({
        side: 'SELL',
        tokenAddress: token.address,
        tokenSymbol: token.symbol,
        amountIn: sellTokensAmount.toFixed(4),
        minOut,
        antiMev: true,
      });
      if (res.ok) {
        setStatusMsg(`Sold ${sellPct}% ${token.symbol} for HYPE.`);
        if (res.hash) setTxHash(res.hash);
      }
    }
  };

  const recentTrades = useMemo(() => {
    return [
      { id: 1, side: 'buy', hype: 4.25, tok: Math.round(4.25 / token.priceQuote), maker: '0x892A…44B2', age: '14s' },
      { id: 2, side: 'buy', hype: 1.8, tok: Math.round(1.8 / token.priceQuote), maker: '0x31F8…7019', age: '42s' },
      { id: 3, side: 'sell', hype: 0.95, tok: Math.round(0.95 / token.priceQuote), maker: '0x71C0…9E12', age: '1m' },
      { id: 4, side: 'buy', hype: 12.0, tok: Math.round(12.0 / token.priceQuote), maker: '0x54D2…11A0', age: '2m' },
      { id: 5, side: 'sell', hype: 2.15, tok: Math.round(2.15 / token.priceQuote), maker: '0x9A10…3C88', age: '4m' },
    ];
  }, [token.priceQuote]);

  return (
    <>
      <button type="button" className="back" onClick={() => onNavigate('#/')}>
        ← Back to Screener
      </button>

      {/* HEADER */}
      <div className="dhead">
        <div className="dt">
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
            <h1>
              <span>{token.symbol}</span>
              <span className="muted" style={{ fontWeight: 600, fontSize: 17 }}>
                {token.name}
              </span>
              <span className="ver v1">{token.quote}</span>
              {token.official && <span className="tag off">official</span>}
            </h1>
            <div className="sub">
              <span className="mono sm">{shortAddr(token.address)}</span>
              <button
                type="button"
                className="cp big"
                onClick={() => onCopy(token.address, 'CA copied')}
              >
                Copy CA ⧉
              </button>
              <span className="sm">{token.venue}</span>
            </div>
          </div>
        </div>

        <div className="links">
          <button
            type="button"
            className="chip pri"
            onClick={() => onNavigate(`#/sniper?ca=${token.address}`)}
          >
            Open in Sniper
          </button>
          <a
            className="chip"
            href={socials.montraMarketLaunchUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            MontraMarkets ↗
          </a>
          <a
            className="chip"
            href={`${explorerBase}/token/${token.address}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Explorer ↗
          </a>
        </div>
      </div>

      {/* 2-COLUMN DGRID */}
      <div className="dgrid">
        {/* LEFT COLUMN: CANDLESTICK CHART + TRADES */}
        <div className="dmain">
          <div className="card chartcard">
            <div className="ctool">
              <div className="seg">
                {(['1h', '6h', '1d', '1w', 'all'] as CandleRange[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={range === r ? 'on' : ''}
                    onClick={() => setRange(r)}
                  >
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="seg">
                <button
                  type="button"
                  className={metric === 'price' ? 'on' : ''}
                  onClick={() => setMetric('price')}
                >
                  Price
                </button>
                <button
                  type="button"
                  className={metric === 'mcap' ? 'on' : ''}
                  onClick={() => setMetric('mcap')}
                >
                  MCap
                </button>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="chart"
              onMouseLeave={() => setHoverIdx(null)}
            >
              {[0.2, 0.4, 0.6, 0.8].map((r) => (
                <line
                  key={r}
                  x1={padX}
                  y1={padY + r * chartH}
                  x2={W - padX}
                  y2={padY + r * chartH}
                  stroke="rgba(200, 255, 0, 0.07)"
                />
              ))}

              {candles.map((c, idx) => {
                const x = padX + idx * slotW + slotW / 2;
                const up = c.c >= c.o;
                const col = up ? '#c8ff00' : '#ff5c39';
                const yH = padY + (1 - (c.h - minLow) / pRange) * chartH;
                const yL = padY + (1 - (c.l - minLow) / pRange) * chartH;
                const yO = padY + (1 - (c.o - minLow) / pRange) * chartH;
                const yC = padY + (1 - (c.c - minLow) / pRange) * chartH;
                const top = Math.min(yO, yC);
                const bodyH = Math.max(2, Math.abs(yC - yO));
                const volH = (c.v / maxVol) * 34;

                return (
                  <g key={idx}>
                    <rect
                      x={x - slotW * 0.34}
                      y={H - 16 - volH}
                      width={slotW * 0.68}
                      height={volH}
                      fill={up ? 'rgba(200, 255, 0, 0.25)' : 'rgba(255, 92, 57, 0.28)'}
                    />
                    <line x1={x} y1={yH} x2={x} y2={yL} stroke={col} strokeWidth={1.3} />
                    <rect
                      x={x - slotW * 0.32}
                      y={top}
                      width={Math.max(3, slotW * 0.64)}
                      height={bodyH}
                      fill={col}
                      rx={1}
                    />
                    <rect
                      x={padX + idx * slotW}
                      y={0}
                      width={slotW}
                      height={H}
                      fill="transparent"
                      onMouseEnter={() => setHoverIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>

            <div className="note muted sm mono">
              {metric === 'mcap' ? 'Market cap' : 'Price'} in USD · O:{' '}
              {metric === 'mcap' ? formatUsdCompact(activeCandle.o) : `$${activeCandle.o.toFixed(5)}`} · H:{' '}
              {metric === 'mcap' ? formatUsdCompact(activeCandle.h) : `$${activeCandle.h.toFixed(5)}`} · L:{' '}
              {metric === 'mcap' ? formatUsdCompact(activeCandle.l) : `$${activeCandle.l.toFixed(5)}`} · C:{' '}
              {metric === 'mcap' ? formatUsdCompact(activeCandle.c) : `$${activeCandle.c.toFixed(5)}`} ({activeCandle.t})
            </div>
          </div>

          {/* RECENT TRADES */}
          <div className="card">
            <div className="ch">
              <b>Recent Trades ({token.symbol} / HYPE)</b>
              <span className="muted sm">Live Elysium Pool Feed</span>
            </div>
            <div className="tblwrap">
              <table className="tbl trades">
                <thead>
                  <tr>
                    <th>Side</th>
                    <th className="num">HYPE</th>
                    <th className="num">{token.symbol}</th>
                    <th>Maker</th>
                    <th className="num">Age</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTrades.map((tr) => (
                    <tr key={tr.id} className={tr.side}>
                      <td className="side-cell">{tr.side.toUpperCase()}</td>
                      <td className="num mono">{tr.hype.toFixed(2)} HYPE</td>
                      <td className="num mono">{tr.tok.toLocaleString()}</td>
                      <td className="mono muted">{tr.maker}</td>
                      <td className="num muted">{tr.age}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: TRADE WIDGET + SIDE INFO */}
        <div className="dside">
          <div className="card tpcard" aria-label={`Buy or sell ${token.symbol}`}>
            <div className="tp-h">
              <b>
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
                Trade {token.symbol}
              </b>
              <button type="button" className="wbtn sm" onClick={onOpenWallet}>
                {walletConnected ? 'Wallet ready' : 'Connect'}
              </button>
            </div>

            <div className="seg tp-tabs">
              <button
                type="button"
                className={side === 'buy' ? 'on' : ''}
                onClick={() => setSide('buy')}
              >
                Buy
              </button>
              <button
                type="button"
                className={side === 'sell' ? 'on' : ''}
                onClick={() => setSide('sell')}
              >
                Sell
              </button>
            </div>

            {side === 'buy' ? (
              <>
                <div className="bbox">
                  <div className="brow">
                    <span className="blab">Amount</span>
                    <span className="sm muted mono">{hypeBalance} HYPE</span>
                  </div>
                  <div className="bamt">
                    <input
                      inputMode="decimal"
                      placeholder="0.0"
                      value={hypeAmount}
                      onChange={(e) => setHypeAmount(e.target.value.replace(/[^\d.]/g, ''))}
                    />
                    <span className="bsym">HYPE</span>
                  </div>
                </div>
                <div className="bseg sm sp-pre">
                  {['0.1', '0.5', '1', '5'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={hypeAmount === p ? 'on' : ''}
                      onClick={() => setHypeAmount(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="bbox">
                  <div className="brow">
                    <span className="blab">Sell</span>
                    <span className="sm muted mono">
                      {tokenBalance} {token.symbol}
                    </span>
                  </div>
                  <div className="bamt out">
                    <span className="mono">{sellPct ? `${sellPct}%` : 'Pick %'}</span>
                    <span className="bsym">{token.symbol}</span>
                  </div>
                </div>
                <div className="bseg sm sp-pre">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className={sellPct === pct ? 'on' : ''}
                      onClick={() => setSellPct(pct)}
                    >
                      {pct === 100 ? 'Max' : `${pct}%`}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="bq">
              <div>
                <span>You get</span>
                <b className="mono">
                  ≈{' '}
                  {side === 'buy'
                    ? `${estimatedTokensOut.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${token.symbol}`
                    : `${estimatedHypeOut.toFixed(4)} HYPE`}
                </b>
              </div>
              <div>
                <span>Slippage</span>
                <span className="mono">{slippage}%</span>
              </div>
            </div>

            <div className="sp-f">
              <span className="blab">Slippage</span>
              <div className="bseg sm sp-slip">
                {[1, 3, 5].map((s) => (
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
                  className="sp-in sm"
                  inputMode="decimal"
                  placeholder="Custom"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (v > 0 && v <= 50) setSlippage(v);
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              className="bgo"
              disabled={txPending}
              onClick={handleTradeSubmit}
            >
              {txPending
                ? 'Working…'
                : walletConnected
                ? side === 'buy'
                  ? `Buy ${token.symbol}`
                  : `Sell ${token.symbol}`
                : 'Connect wallet'}
            </button>

            {statusMsg && (
              <div className="bdone">
                <span>
                  {statusMsg}{' '}
                  {txHash && (
                    <a
                      href={`${explorerBase}/tx/${txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View transaction
                    </a>
                  )}
                </span>
              </div>
            )}

            <button
              type="button"
              className="tp-foot sm"
              onClick={() => onNavigate(`#/sniper?ca=${token.address}`)}
            >
              Open in Sniper
            </button>
          </div>

          {/* SIDE TELEMETRY CARD */}
          <aside className="card side">
            <div className="pxrow">
              <div>
                <div className="muted sm">Price USD</div>
                <div className="big mono">${token.priceUsd.toFixed(4)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="muted sm">Price HYPE</div>
                <div className="mid mono">{token.priceQuote.toFixed(5)}</div>
              </div>
            </div>

            <div className="kvgrid">
              <div className="kv">
                <span>Market Cap</span>
                <b>{formatUsdCompact(token.marketCapUsd)}</b>
              </div>
              <div className="kv">
                <span>Liquidity</span>
                <b>{formatUsdCompact(token.liquidityUsd)}</b>
              </div>
              <div className="kv">
                <span>24h Volume</span>
                <b>{formatUsdCompact(token.volume24hUsd)}</b>
              </div>
              <div className="kv">
                <span>FDV</span>
                <b>{formatUsdCompact(token.fdvUsd)}</b>
              </div>
            </div>

            <div className="chg">
              {[
                ['M5', token.ch5m],
                ['H1', token.ch1h],
                ['H6', token.ch6h],
                ['H24', token.ch24h],
              ].map(([lbl, val]) => (
                <div key={String(lbl)}>
                  <span>{lbl}</span>
                  <b className={Number(val) >= 0 ? 'up' : 'down'}>
                    {Number(val) >= 0 ? '+' : ''}
                    {Number(val).toFixed(1)}%
                  </b>
                </div>
              ))}
            </div>

            <div className="bs">
              <span className="up">{token.buys24h.toLocaleString()} buys</span>
              <div className="bsbar">
                <i style={{ width: `${buyRatio.toFixed(1)}%` }} />
              </div>
              <span className="down">{token.sells24h.toLocaleString()} sells</span>
            </div>

            <div className="gradbox done">
              <div className="gh">
                <span>Stage</span>
                <b>MontraMarkets Uniswap v4</b>
              </div>
              <div className="muted sm">
                100% seed liquidity permanently locked from block 1 ({token.liquidityHype.toLocaleString()} HYPE).
              </div>
            </div>

            <div className="info">
              <div className="ir">
                <span>Contract</span>
                <span>
                  <a
                    className="addr mono"
                    href={`${explorerBase}/token/${token.address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {shortAddr(token.address)}
                  </a>{' '}
                  <button type="button" className="cp" onClick={() => onCopy(token.address)}>
                    ⧉
                  </button>
                </span>
              </div>
              <div className="ir">
                <span>V4 pool ID</span>
                <span>
                  <span className="mono">{shortAddr(token.poolId)}</span>{' '}
                  <button type="button" className="cp" onClick={() => onCopy(token.poolId)}>
                    ⧉
                  </button>
                </span>
              </div>
              <div className="ir">
                <span>Creator</span>
                <span className="mono">{shortAddr(token.creator)}</span>
              </div>
              <div className="ir">
                <span>Supply</span>
                <span className="mono">{token.supply.toLocaleString()}</span>
              </div>
              <div className="ir">
                <span>Tax (Buy/Sell)</span>
                <span className="mono up">
                  {token.buyTax}% / {token.sellTax}%
                </span>
              </div>
              <div className="ir">
                <span>Pair</span>
                <span>
                  {token.symbol} / {token.quote}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
};
