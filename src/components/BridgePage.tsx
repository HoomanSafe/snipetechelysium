import React, { useState } from 'react';
import { ChainNetworkConfig, ELYSIUM_NETWORKS } from '../config/elysiumConfig';
import { shortAddr } from './TopBar';

interface BridgePageProps {
  walletAddress: string | null;
  hypeBalance: string;
  onOpenWallet: () => void;
  onSwitchNetwork: (target: ChainNetworkConfig) => Promise<boolean>;
}

const SOURCE_CHAINS = [
  { id: 999, name: 'HyperEVM (Hyperliquid L1)' },
  { id: 42161, name: 'Arbitrum One' },
  { id: 8453, name: 'Base' },
  { id: 1, name: 'Ethereum Mainnet' },
];

export const BridgePage: React.FC<BridgePageProps> = ({
  walletAddress,
  hypeBalance,
  onOpenWallet,
  onSwitchNetwork,
}) => {
  const [direction, setDirection] = useState<'in' | 'out'>('in');
  const [externalChainId, setExternalChainId] = useState<number>(999);
  const [asset, setAsset] = useState<'HYPE' | 'ETH' | 'USDC'>('HYPE');
  const [amount, setAmount] = useState('10');
  const [bridgeMsg, setBridgeMsg] = useState<string | null>(null);

  const numericAmt = Math.max(0, Number(amount) || 0);
  const receivedAmt = numericAmt * 0.9985;

  const handleBridgeAction = async () => {
    setBridgeMsg(null);
    if (!walletAddress) {
      onOpenWallet();
      return;
    }
    const targetNet =
      direction === 'in'
        ? ELYSIUM_NETWORKS['hyperevm-mainnet']
        : ELYSIUM_NETWORKS['elysium-mainnet'];
    await onSwitchNetwork(targetNet);
    setBridgeMsg(
      `Bridge route ready: ${amount} ${asset} ${
        direction === 'in' ? 'into Elysium Chain (99901)' : 'to HyperEVM (999)'
      }.`
    );
  };

  return (
    <section className="bridge">
      <div className="bhead">
        <div>
          <h1>Bridge</h1>
          <p className="muted">
            Move HYPE and stable assets between HyperEVM and Elysium Chain.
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

      <div className="bcard">
        {/* FROM BOX */}
        <div className="bbox">
          <div className="brow">
            <span className="blab">From</span>
            {direction === 'out' ? (
              <div className="bchain fixed">
                <i className="dot" />
                <span>Elysium Chain</span>
              </div>
            ) : (
              <label className="bchain">
                <select
                  value={externalChainId}
                  onChange={(e) => setExternalChainId(Number(e.target.value))}
                  aria-label="From chain"
                >
                  {SOURCE_CHAINS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path
                    d="m6 9 6 6 6-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </label>
            )}
          </div>

          <div className="bseg" role="radiogroup">
            {(['HYPE', 'ETH', 'USDC'] as const).map((sym) => (
              <button
                key={sym}
                type="button"
                className={asset === sym ? 'on' : ''}
                onClick={() => setAsset(sym)}
              >
                <span>{sym}</span>
              </button>
            ))}
          </div>

          <div className="bamt">
            <input
              inputMode="decimal"
              placeholder="0.0"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              aria-label="Amount to bridge"
            />
            <span className="bsym">{asset}</span>
          </div>

          <div className="bbal">
            <span>{walletAddress ? `Balance: ${hypeBalance} HYPE` : ''}</span>
            {walletAddress && Number(hypeBalance) > 0 && (
              <button type="button" onClick={() => setAmount(hypeBalance)}>
                Max
              </button>
            )}
          </div>
        </div>

        {/* FLIP BUTTON */}
        <button
          type="button"
          className="bflip"
          title="Swap direction"
          aria-label="Swap direction"
          onClick={() => setDirection((d) => (d === 'in' ? 'out' : 'in'))}
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
          </svg>
        </button>

        {/* TO BOX */}
        <div className="bbox">
          <div className="brow">
            <span className="blab">To</span>
            {direction === 'in' ? (
              <div className="bchain fixed">
                <i className="dot" />
                <span>Elysium Chain</span>
              </div>
            ) : (
              <label className="bchain">
                <select
                  value={externalChainId}
                  onChange={(e) => setExternalChainId(Number(e.target.value))}
                  aria-label="To chain"
                >
                  {SOURCE_CHAINS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path
                    d="m6 9 6 6 6-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </label>
            )}
          </div>

          <div className="bamt out">
            <span className="mono">{receivedAmt > 0 ? receivedAmt.toFixed(4) : '0.0'}</span>
            <span className="bsym">{asset}</span>
          </div>
        </div>

        <div className="bq">
          <div>
            <span>Estimated received</span>
            <span className="mono">
              {receivedAmt.toFixed(4)} {asset}
            </span>
          </div>
          <div>
            <span>Settlement time</span>
            <span className="mono">~15 seconds</span>
          </div>
          <div>
            <span>Relay fee</span>
            <span className="mono">0.15%</span>
          </div>
        </div>

        <button
          type="button"
          className="bgo"
          disabled={numericAmt <= 0}
          onClick={handleBridgeAction}
        >
          {walletAddress ? `Bridge ${asset} to ${direction === 'in' ? 'Elysium' : 'L1'}` : 'Connect wallet'}
        </button>

        {bridgeMsg && <div className="bdone">{bridgeMsg}</div>}
      </div>
    </section>
  );
};
