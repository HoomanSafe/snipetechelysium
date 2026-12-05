import React, { useState } from 'react';
import {
  ProtocolContractsConfig,
  SiteSocialConfig,
  SNIPETECH_LOGO_URL,
} from '../config/elysiumConfig';

interface FooterBarProps {
  contracts: ProtocolContractsConfig;
  socials: SiteSocialConfig;
  onNavigate: (hash: string) => void;
  onCopy: (text: string, label?: string) => void;
  onOpenConfig: () => void;
}

export const FooterBar: React.FC<FooterBarProps> = ({
  contracts,
  socials,
  onNavigate,
  onCopy,
  onOpenConfig,
}) => {
  const [copied, setCopied] = useState(false);

  return (
    <footer className="foot pfoot">
      <div className="pf-in">
        <span className="pf-brand">
          <img src={SNIPETECH_LOGO_URL} alt="SNIPETECH logo" width={22} height={22} />
          <b>SNIPE</b>
          <i>TECH</i>
          <span className="muted sm" style={{ marginLeft: 6 }}>
            · $SNIPETECH / HYPE on Elysium
          </span>
        </span>

        <div className="pf-ca">
          <span className="muted">$SNIPETECH</span>
          <button
            type="button"
            className="ca-full"
            onClick={() => onNavigate(`#/token/${contracts.snipetechToken}`)}
          >
            {contracts.snipetechToken}
          </button>
          <button
            type="button"
            className="ca-cp"
            onClick={() => {
              onCopy(contracts.snipetechToken, 'SNIPETECH CA copied');
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? 'Copied' : 'Copy CA'}
          </button>
          <a
            className="buy-btn sm"
            href={socials.montraMarketLaunchUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buy on MontraMarkets
          </a>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
          <a
            className="x-foot"
            href={socials.xUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span>@{socials.xHandle}</span>
          </a>

          <a
            className="x-foot"
            href={socials.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor">
              <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
            </svg>
            <span>Telegram</span>
          </a>

          <button type="button" className="x-foot" onClick={onOpenConfig}>
            Edit Links &amp; CA
          </button>
        </div>
      </div>
    </footer>
  );
};
