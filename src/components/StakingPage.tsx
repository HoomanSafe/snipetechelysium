import React, { useState } from 'react';
import { ELYSIUM_NETWORKS, ProtocolContractsConfig } from '../config/elysiumConfig';
import { shortAddr } from './TopBar';

interface StakingPageProps {
  contracts: ProtocolContractsConfig;
  walletAddress: string | null;
  snipetechBalance: string;
  stakedAmount: string;
  pendingHypeRewards: string;
  txPending: boolean;
  onOpenWallet: () => void;
  onCopy: (text: string, label?: string) => void;
  onExecuteStaking: (
    action: 'APPROVE' | 'STAKE' | 'UNSTAKE' | 'CLAIM',
    amount?: string
  ) => Promise<{ ok: boolean; hash?: string; error?: string }>;
}

const LOCK_TIERS = [
  { id: 0, days: 30, mult: '1.25x', bps: 12500 },
  { id: 1, days: 90, mult: '2.00x', bps: 20000 },
  { id: 2, days: 180, mult: '3.00x', bps: 30000 },
];

export const StakingPage: React.FC<StakingPageProps> = ({
  contracts,
  walletAddress,
  snipetechBalance,
  stakedAmount,
  pendingHypeRewards,
  txPending,
  onOpenWallet,
  onCopy,
  onExecuteStaking,
}) => {
  const [stakeAmt, setStakeAmt] = useState('25000');
  const [tierIdx, setTierIdx] = useState(1);
  const [approved, setApproved] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const explorerBase = ELYSIUM_NETWORKS['elysium-mainnet'].explorerUrl;
  const numericAmt = Math.max(0, Number(stakeAmt) || 0);
  const activeTier = LOCK_TIERS[tierIdx];
  const rewardWeight = (numericAmt * activeTier.bps) / 10000;

  const handleStakeFlow = async () => {
    setStatusMsg(null);
    setTxHash(null);
    if (!walletAddress) {
      onOpenWallet();
      return;
    }
    if (!approved) {
      const res = await onExecuteStaking('APPROVE', stakeAmt);
      if (res.ok) {
        setApproved(true);
        setStatusMsg('Approved SNIPETECH. Now click Stake to deposit into the HYPE Vault.');
        if (res.hash) setTxHash(res.hash);
      }
    } else {
      const res = await onExecuteStaking('STAKE', stakeAmt);
      if (res.ok) {
        setStatusMsg(`Staked ${Number(stakeAmt).toLocaleString()} SNIPETECH.`);
        if (res.hash) setTxHash(res.hash);
      }
    }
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
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <ellipse cx="12" cy="6" rx="7" ry="3" />
              <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
            </svg>
          </span>
          <h1>Staking</h1>
          <p className="muted">
            Stake $SNIPETECH to earn 75% of all SnipeTech router fees paid directly in native HYPE.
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

      {/* 4 STATS */}
      <div className="sk-stats">
        <div className="kv">
          <span>Total staked</span>
          <b>184,420,000</b>
          <em>18.44% of supply</em>
        </div>
        <div className="kv">
          <span>HYPE RevShare APR</span>
          <b className="up">42.8%</b>
          <em>Paid in native HYPE</em>
        </div>
        <div className="kv">
          <span>Your staked</span>
          <b>{walletAddress ? stakedAmount : '—'}</b>
          <em>SNIPETECH</em>
        </div>
        <div className="kv">
          <span>Claimable HYPE</span>
          <b className="up">{walletAddress ? pendingHypeRewards : '—'}</b>
          {walletAddress && Number(pendingHypeRewards) > 0 ? (
            <button
              type="button"
              className="sk-btn pri"
              style={{ marginTop: 6 }}
              disabled={txPending}
              onClick={() => onExecuteStaking('CLAIM')}
            >
              Claim HYPE
            </button>
          ) : (
            <em>Claimable any time</em>
          )}
        </div>
      </div>

      {/* 2-COL STAKING GRID */}
      <div className="sk-grid">
        <div className="bcard">
          <div className="bbox">
            <div className="brow">
              <span className="blab">Stake</span>
              <span className="sm muted mono">
                {walletAddress ? `Balance ${snipetechBalance}` : ''}
              </span>
            </div>
            <div className="bamt">
              <input
                inputMode="decimal"
                placeholder="0.0"
                value={stakeAmt}
                onChange={(e) => setStakeAmt(e.target.value.replace(/[^\d.]/g, ''))}
              />
              <span className="bsym">SNIPETECH</span>
            </div>
            {walletAddress && (
              <div className="bbal">
                <span />
                <button
                  type="button"
                  onClick={() => setStakeAmt(snipetechBalance.replace(/,/g, ''))}
                >
                  Max
                </button>
              </div>
            )}
          </div>

          <div className="blab">Lock period</div>
          <div className="sk-tiers">
            {LOCK_TIERS.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                className={`sk-tier ${tierIdx === idx ? 'on' : ''}`}
                onClick={() => setTierIdx(idx)}
              >
                <span className="sk-td">{t.days} days</span>
                <span className="sk-tm">{t.mult}</span>
                <span className="sk-tl">Weight</span>
              </button>
            ))}
          </div>

          <div className="bq">
            <div>
              <span>Reward weight</span>
              <span className="mono">{rewardWeight.toLocaleString()}</span>
            </div>
          </div>

          <button
            type="button"
            className="bgo"
            disabled={txPending || numericAmt <= 0}
            onClick={handleStakeFlow}
          >
            {txPending
              ? 'Working…'
              : walletAddress
              ? approved
                ? 'Stake SNIPETECH'
                : 'Approve SNIPETECH'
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
        </div>

        {/* RIGHT: POSITIONS & HOW IT WORKS */}
        <div className="card sk-card">
          <div className="sk-ct">
            <h2>Your positions</h2>
            <span className="muted sm">
              Vault:{' '}
              <button
                type="button"
                className="cp"
                onClick={() => onCopy(contracts.stakingVault, 'Vault CA copied')}
              >
                {shortAddr(contracts.stakingVault)} ⧉
              </button>
            </span>
          </div>

          {Number(stakedAmount.replace(/,/g, '')) > 0 ? (
            <div className="tblwrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Amount</th>
                    <th>Lock</th>
                    <th>Rewards</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono">{stakedAmount}</td>
                    <td>Active</td>
                    <td className="mono up">{pendingHypeRewards} HYPE</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="sk-btn pri"
                        disabled={txPending}
                        onClick={() =>
                          onExecuteStaking('UNSTAKE', stakedAmount.replace(/,/g, ''))
                        }
                      >
                        Unstake
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty" style={{ padding: '24px 16px' }}>
              No active staking positions yet.
            </div>
          )}

          <div className="sk-how" style={{ borderTop: '1px solid var(--line-soft)' }}>
            <div>
              <b>1</b>
              <div>
                <strong>0.80% Router Fee in HYPE</strong>
                <span>Every sniper and swap transaction routed on Elysium collects a 0.80% fee in native HYPE.</span>
              </div>
            </div>
            <div>
              <b>2</b>
              <div>
                <strong>75% Streamed to Stakers</strong>
                <span>SnipeTechSniperRouter automatically forwards 75% of collected HYPE straight to this Vault.</span>
              </div>
            </div>
            <div>
              <b>3</b>
              <div>
                <strong>Claim Native HYPE Anytime</strong>
                <span>Rewards accrue per block based on your weighted SNIPETECH share and settle in HYPE.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
