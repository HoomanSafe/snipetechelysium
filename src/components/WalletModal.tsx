import React, { useEffect, useState } from 'react';
import { Wallet } from 'ethers';
import {
  ChainNetworkConfig,
  ELYSIUM_NETWORKS,
  ProtocolContractsConfig,
  SiteSocialConfig,
} from '../config/elysiumConfig';

interface WalletModalProps {
  open: boolean;
  initialTab: 'tw' | 'ext' | 'config';
  onClose: () => void;
  onCopy: (text: string, label?: string) => void;
  browserAddress: string | null;
  hypeBalance: string;
  isConnecting: boolean;
  onConnectBrowser: () => Promise<void>;
  onDisconnectBrowser: () => void;
  onSwitchNetwork: (net: ChainNetworkConfig) => Promise<boolean>;
  tradingWalletAddress: string | null;
  onSetTradingWallet: (addr: string | null) => void;
  contracts: ProtocolContractsConfig;
  onSaveContracts: (next: ProtocolContractsConfig) => void;
  socials: SiteSocialConfig;
  onSaveSocials: (next: SiteSocialConfig) => void;
}

const TW_STORAGE_KEY = 'snipetech_elysium_tw_pk_v1';

export const WalletModal: React.FC<WalletModalProps> = ({
  open,
  initialTab,
  onClose,
  onCopy,
  browserAddress,
  hypeBalance,
  isConnecting,
  onConnectBrowser,
  onDisconnectBrowser,
  onSwitchNetwork,
  tradingWalletAddress,
  onSetTradingWallet,
  contracts,
  onSaveContracts,
  socials,
  onSaveSocials,
}) => {
  const [tab, setTab] = useState<'tw' | 'ext' | 'config'>(initialTab);
  const [twPrivateKey, setTwPrivateKey] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TW_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [importKeyInput, setImportKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const [draftContracts, setDraftContracts] = useState(contracts);
  const [draftSocials, setDraftSocials] = useState(socials);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setDraftContracts(contracts);
      setDraftSocials(socials);
      setErrMsg(null);
      setSavedNotice(false);
    }
  }, [open, initialTab, contracts, socials]);

  if (!open) return null;

  const handleGenerateTw = () => {
    setErrMsg(null);
    const w = Wallet.createRandom();
    try {
      localStorage.setItem(TW_STORAGE_KEY, w.privateKey);
    } catch {
      // ignore
    }
    setTwPrivateKey(w.privateKey);
    onSetTradingWallet(w.address);
    setShowKey(true);
  };

  const handleImportTw = (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    try {
      const normalized = importKeyInput.trim().startsWith('0x')
        ? importKeyInput.trim()
        : `0x${importKeyInput.trim()}`;
      const w = new Wallet(normalized);
      localStorage.setItem(TW_STORAGE_KEY, w.privateKey);
      setTwPrivateKey(w.privateKey);
      onSetTradingWallet(w.address);
      setImportKeyInput('');
    } catch {
      setErrMsg('Invalid EVM private key.');
    }
  };

  const handleDeleteTw = () => {
    try {
      localStorage.removeItem(TW_STORAGE_KEY);
    } catch {
      // ignore
    }
    setTwPrivateKey(null);
    onSetTradingWallet(null);
    setShowKey(false);
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveContracts(draftContracts);
    onSaveSocials(draftSocials);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div
      className="bmodal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bpick tw-p" role="dialog" aria-label="Wallet and Config">
        <div className="tw-h">
          <b>Wallet &amp; Config</b>
          <button type="button" className="tw-x" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="seg tw-tabs">
          <button
            type="button"
            className={tab === 'tw' ? 'on' : ''}
            onClick={() => setTab('tw')}
          >
            Trading wallet
          </button>
          <button
            type="button"
            className={tab === 'ext' ? 'on' : ''}
            onClick={() => setTab('ext')}
          >
            Browser wallet
          </button>
          <button
            type="button"
            className={tab === 'config' ? 'on' : ''}
            onClick={() => setTab('config')}
          >
            Contracts &amp; Socials
          </button>
        </div>

        {/* TAB 1: TRADING WALLET */}
        {tab === 'tw' && (
          <div className="tw-live">
            {tradingWalletAddress && twPrivateKey ? (
              <>
                <div className="tw-addr">
                  <span className="blab">Elysium Sniper Trading Wallet</span>
                  <b className="mono">{tradingWalletAddress}</b>
                  <span className="muted sm">
                    Send HYPE on Elysium Chain (99901) to fund instant 1-click snipes.
                  </span>
                </div>

                <div className="tw-acts">
                  <button
                    type="button"
                    className="sk-btn"
                    onClick={() => onCopy(tradingWalletAddress, 'Trading wallet copied')}
                  >
                    Copy address
                  </button>
                  <button
                    type="button"
                    className="sk-btn"
                    onClick={() => setShowKey((v) => !v)}
                  >
                    {showKey ? 'Hide key' : 'Export key'}
                  </button>
                  <button
                    type="button"
                    className="sk-btn"
                    style={{ color: 'var(--down)' }}
                    onClick={handleDeleteTw}
                  >
                    Clear wallet
                  </button>
                </div>

                {showKey && (
                  <div className="tw-form">
                    <div className="tw-key mono">{twPrivateKey}</div>
                    <button
                      type="button"
                      className="sk-btn"
                      onClick={() => onCopy(twPrivateKey, 'Private key copied')}
                    >
                      Copy private key
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="tw-form">
                <p className="muted sm">
                  Create a dedicated local EVM sniper wallet or import a key for instant Elysium
                  Chain execution without popup confirmations.
                </p>
                <button type="button" className="bgo" onClick={handleGenerateTw}>
                  Create Trading Wallet
                </button>
                <form onSubmit={handleImportTw} className="tw-form" style={{ marginTop: 6 }}>
                  <input
                    type="password"
                    className="tw-in"
                    placeholder="Or paste 0x private key to import..."
                    value={importKeyInput}
                    onChange={(e) => setImportKeyInput(e.target.value)}
                  />
                  <button type="submit" className="sk-btn pri">
                    Import Private Key
                  </button>
                </form>
                {errMsg && <div className="berr">{errMsg}</div>}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: BROWSER WALLET */}
        {tab === 'ext' && (
          <div className="tw-live">
            {browserAddress ? (
              <>
                <div className="tw-addr">
                  <span className="blab">Connected Browser Wallet</span>
                  <b className="mono">{browserAddress}</b>
                  <span className="muted sm mono">Balance: {hypeBalance} HYPE</span>
                </div>
                <div className="tw-acts">
                  <button
                    type="button"
                    className="sk-btn pri"
                    onClick={() => onSwitchNetwork(ELYSIUM_NETWORKS['elysium-mainnet'])}
                  >
                    Switch to Elysium (99901)
                  </button>
                  <button
                    type="button"
                    className="sk-btn"
                    onClick={() => onSwitchNetwork(ELYSIUM_NETWORKS['hyperevm-mainnet'])}
                  >
                    Switch to HyperEVM (999)
                  </button>
                  <button
                    type="button"
                    className="sk-btn"
                    style={{ color: 'var(--down)' }}
                    onClick={onDisconnectBrowser}
                  >
                    Disconnect
                  </button>
                </div>
              </>
            ) : (
              <div className="tw-form">
                <p className="muted sm">
                  Connect MetaMask, Rabby, or any EIP-1193 wallet and switch to Elysium Mainnet
                  (Chain ID 99901, Gas Token HYPE).
                </p>
                <button
                  type="button"
                  className="bgo"
                  disabled={isConnecting}
                  onClick={onConnectBrowser}
                >
                  {isConnecting ? 'Connecting…' : 'Connect Browser Wallet'}
                </button>
                <button
                  type="button"
                  className="sk-btn"
                  onClick={() => onSwitchNetwork(ELYSIUM_NETWORKS['elysium-mainnet'])}
                >
                  Add Elysium Mainnet (99901) to Wallet
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CONTRACTS & REPLACEABLE SOCIAL LINKS */}
        {tab === 'config' && (
          <form onSubmit={handleSaveConfig} className="tw-form">
            <span className="blab">Social Links (Replace X &amp; Telegram)</span>
            <input
              type="url"
              className="tw-in"
              placeholder="X (Twitter) URL"
              value={draftSocials.xUrl}
              onChange={(e) => setDraftSocials({ ...draftSocials, xUrl: e.target.value })}
            />
            <input
              type="text"
              className="tw-in"
              placeholder="X Handle (without @)"
              value={draftSocials.xHandle}
              onChange={(e) => setDraftSocials({ ...draftSocials, xHandle: e.target.value })}
            />
            <input
              type="url"
              className="tw-in"
              placeholder="Telegram URL"
              value={draftSocials.telegramUrl}
              onChange={(e) => setDraftSocials({ ...draftSocials, telegramUrl: e.target.value })}
            />
            <input
              type="url"
              className="tw-in"
              placeholder="MontraMarkets Launch URL"
              value={draftSocials.montraMarketLaunchUrl}
              onChange={(e) =>
                setDraftSocials({ ...draftSocials, montraMarketLaunchUrl: e.target.value })
              }
            />

            <span className="blab" style={{ marginTop: 6 }}>
              Elysium Contracts (SNIPETECH / HYPE)
            </span>
            <input
              type="text"
              className="tw-in"
              placeholder="SNIPETECH Token CA"
              value={draftContracts.snipetechToken}
              onChange={(e) =>
                setDraftContracts({ ...draftContracts, snipetechToken: e.target.value.trim() })
              }
            />
            <input
              type="text"
              className="tw-in"
              placeholder="SnipeTechSniperRouter CA"
              value={draftContracts.sniperRouter}
              onChange={(e) =>
                setDraftContracts({ ...draftContracts, sniperRouter: e.target.value.trim() })
              }
            />
            <input
              type="text"
              className="tw-in"
              placeholder="SnipeTechStakingVault CA"
              value={draftContracts.stakingVault}
              onChange={(e) =>
                setDraftContracts({ ...draftContracts, stakingVault: e.target.value.trim() })
              }
            />

            <button type="submit" className="bgo" style={{ marginTop: 4 }}>
              Save Contracts &amp; Socials
            </button>
            {savedNotice && (
              <div className="bdone">
                Saved! Header, Footer, and Smart Contract targets updated.
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
