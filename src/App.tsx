import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Wallet } from 'ethers';
import {
  ELYSIUM_MARKET_PAIRS,
  loadSavedContracts,
  loadSavedSocials,
  ProtocolContractsConfig,
  saveContractsConfig,
  saveSocialsConfig,
  SiteSocialConfig,
} from './config/elysiumConfig';
import { useElysiumWallet } from './hooks/useElysiumWallet';
import { SnipeRoute, TopBar } from './components/TopBar';
import { TickerBar } from './components/TickerBar';
import { ScreenerPage } from './components/ScreenerPage';
import { TokenDetailPage } from './components/TokenDetailPage';
import { SniperPage } from './components/SniperPage';
import { BridgePage } from './components/BridgePage';
import { StakingPage } from './components/StakingPage';
import { FooterBar } from './components/FooterBar';
import { WalletModal } from './components/WalletModal';

function parseHash(hash: string): SnipeRoute {
  const clean = (hash || '#/').replace(/^#/, '');
  const [pathPart, queryPart = ''] = clean.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const params = new URLSearchParams(queryPart);

  const tokMatch = /^\/token\/(0x[0-9a-fA-F]{40})\/?$/i.exec(path);
  if (tokMatch) return { page: 'token', address: tokMatch[1].toLowerCase() };
  if (path === '/sniper' || path.startsWith('/sniper/')) {
    return { page: 'sniper', ca: (params.get('ca') || '').trim() };
  }
  if (path === '/bridge' || path.startsWith('/bridge/')) return { page: 'bridge' };
  if (path === '/staking' || path.startsWith('/staking/')) return { page: 'staking' };
  return { page: 'screener', q: params.get('q') || '' };
}

export default function App() {
  const [route, setRoute] = useState<SnipeRoute>(() =>
    parseHash(typeof window !== 'undefined' ? window.location.hash : '#/')
  );
  const [contracts, setContracts] = useState<ProtocolContractsConfig>(() => loadSavedContracts());
  const [socials, setSocials] = useState<SiteSocialConfig>(() => loadSavedSocials());
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletTab, setWalletTab] = useState<'tw' | 'ext' | 'config'>('ext');
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef<number | null>(null);

  const [tradingWalletAddress, setTradingWalletAddress] = useState<string | null>(() => {
    try {
      const pk = localStorage.getItem('snipetech_elysium_tw_pk_v1');
      return pk ? new Wallet(pk).address : null;
    } catch {
      return null;
    }
  });

  const wallet = useElysiumWallet('elysium-mainnet', contracts);

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 1800);
  }, []);

  const handleCopy = useCallback(
    (text: string, label = 'Copied') => {
      if (!text) return;
      navigator.clipboard
        ?.writeText(text)
        .then(() => showToast(label))
        .catch(() => showToast('Copy failed'));
    },
    [showToast]
  );

  const handleNavigate = useCallback((nextHash: string) => {
    const target = nextHash.startsWith('#') ? nextHash : `#${nextHash}`;
    if (window.location.hash === target) {
      setRoute(parseHash(target));
    } else {
      window.location.hash = target;
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const tokens = useMemo(() => {
    return ELYSIUM_MARKET_PAIRS.map((t) =>
      t.id === 'snipetech-hype' ? { ...t, address: contracts.snipetechToken } : t
    );
  }, [contracts.snipetechToken]);

  const tickerItems = useMemo(
    () => tokens.slice().sort((a, b) => b.marketCapUsd - a.marketCapUsd),
    [tokens]
  );

  const handleSaveContracts = (next: ProtocolContractsConfig) => {
    setContracts(next);
    saveContractsConfig(next);
  };

  const handleSaveSocials = (next: SiteSocialConfig) => {
    setSocials(next);
    saveSocialsConfig(next);
  };

  const openWalletModal = (tab?: 'tw' | 'ext' | 'config') => {
    setWalletTab(tab || 'ext');
    setWalletOpen(true);
  };

  const detailToken =
    route.page === 'token'
      ? tokens.find((t) => t.address.toLowerCase() === route.address.toLowerCase()) || tokens[0]
      : tokens[0];

  const activeAddress = wallet.address || tradingWalletAddress;

  return (
    <>
      <TopBar
        route={route}
        tokens={tokens}
        contracts={contracts}
        socials={socials}
        walletAddress={wallet.address}
        tradingWalletAddress={tradingWalletAddress}
        onNavigate={handleNavigate}
        onCopy={handleCopy}
        onOpenWallet={openWalletModal}
      />

      <TickerBar items={tickerItems} onNavigate={handleNavigate} />

      <main className="app">
        {wallet.lastError && (
          <div className="berr" style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{wallet.lastError}</span>
            <button type="button" onClick={() => wallet.setLastError(null)} style={{ textDecoration: 'underline', marginLeft: 12 }}>
              Dismiss
            </button>
          </div>
        )}

        {route.page === 'screener' && (
          <ScreenerPage
            tokens={tokens}
            searchQuery={route.q || ''}
            socials={socials}
            onNavigate={handleNavigate}
            onRefresh={() => {
              if (wallet.address) wallet.refreshBalances(wallet.address);
            }}
          />
        )}

        {route.page === 'token' && (
          <TokenDetailPage
            token={detailToken}
            socials={socials}
            hypeBalance={wallet.hypeBalance}
            tokenBalance={wallet.snipetechBalance}
            walletConnected={Boolean(activeAddress)}
            txPending={wallet.txPending}
            onNavigate={handleNavigate}
            onCopy={handleCopy}
            onOpenWallet={() => openWalletModal('ext')}
            onExecuteSwap={wallet.executeSnipeOrSwap}
          />
        )}

        {route.page === 'sniper' && (
          <SniperPage
            initialCa={route.ca}
            tokens={tokens}
            walletAddress={activeAddress}
            hypeBalance={wallet.hypeBalance}
            tokenBalance={wallet.snipetechBalance}
            txPending={wallet.txPending}
            txLogs={wallet.txLogs}
            onOpenWallet={() => openWalletModal('tw')}
            onCopy={handleCopy}
            onExecuteSwap={wallet.executeSnipeOrSwap}
          />
        )}

        {route.page === 'bridge' && (
          <BridgePage
            walletAddress={wallet.address}
            hypeBalance={wallet.hypeBalance}
            onOpenWallet={() => openWalletModal('ext')}
            onSwitchNetwork={wallet.switchOrAddNetwork}
          />
        )}

        {route.page === 'staking' && (
          <StakingPage
            contracts={contracts}
            walletAddress={wallet.address}
            snipetechBalance={wallet.snipetechBalance}
            stakedAmount={wallet.stakedAmount}
            pendingHypeRewards={wallet.pendingHypeRewards}
            txPending={wallet.txPending}
            onOpenWallet={() => openWalletModal('ext')}
            onCopy={handleCopy}
            onExecuteStaking={wallet.executeStakingAction}
          />
        )}
      </main>

      <FooterBar
        contracts={contracts}
        socials={socials}
        onNavigate={handleNavigate}
        onCopy={handleCopy}
        onOpenConfig={() => openWalletModal('config')}
      />

      <WalletModal
        open={walletOpen}
        initialTab={walletTab}
        onClose={() => setWalletOpen(false)}
        onCopy={handleCopy}
        browserAddress={wallet.address}
        hypeBalance={wallet.hypeBalance}
        isConnecting={wallet.isConnecting}
        onConnectBrowser={wallet.connectWallet}
        onDisconnectBrowser={wallet.disconnectWallet}
        onSwitchNetwork={wallet.switchOrAddNetwork}
        tradingWalletAddress={tradingWalletAddress}
        onSetTradingWallet={setTradingWalletAddress}
        contracts={contracts}
        onSaveContracts={handleSaveContracts}
        socials={socials}
        onSaveSocials={handleSaveSocials}
      />

      {toastMsg && (
        <div className="toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </>
  );
}
