import React from 'react';
import { MarketPairItem, SNIPETECH_LOGO_URL } from '../config/elysiumConfig';
import { formatUsdCompact } from './TopBar';

interface TickerBarProps {
  items: MarketPairItem[];
  onNavigate: (hash: string) => void;
}

export const TickerBar: React.FC<TickerBarProps> = ({ items, onNavigate }) => {
  if (!items.length) return null;

  const renderLoop = (prefix: string) =>
    items.map((item, idx) => (
      <button
        key={`${prefix}-${item.address}`}
        type="button"
        onClick={() => onNavigate(`#/token/${item.address}`)}
      >
        <span className="tr">#{idx + 1}</span>
        <span
          className="tlogo"
          style={{ width: 18, height: 18 }}
        >
          {item.symbol === 'SNIPETECH' ? (
            <img src={SNIPETECH_LOGO_URL} alt={item.symbol} />
          ) : (
            <span className="ph" style={{ fontSize: 9 }}>
              {item.symbol.slice(0, 2)}
            </span>
          )}
        </span>
        <b>{item.symbol}</b>
        <span className="mono">${item.priceUsd < 0.01 ? item.priceUsd.toFixed(4) : item.priceUsd.toFixed(3)}</span>
        <span className={`mono ${item.ch24h >= 0 ? 'up' : 'down'}`}>
          {item.ch24h >= 0 ? '+' : ''}
          {item.ch24h.toFixed(1)}%
        </span>
        <span className="muted">{formatUsdCompact(item.marketCapUsd)}</span>
      </button>
    ));

  return (
    <div className="ticker">
      <span className="tl">Top market cap</span>
      <div className="tt">
        <div className="tin">
          {renderLoop('a')}
          {renderLoop('b')}
        </div>
      </div>
    </div>
  );
};
