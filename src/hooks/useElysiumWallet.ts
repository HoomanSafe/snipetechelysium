import { useCallback, useEffect, useState } from 'react';
import { BrowserProvider, Contract, JsonRpcProvider, formatEther, formatUnits, parseEther, parseUnits } from 'ethers';
import { ELYSIUM_NETWORKS, ChainNetworkConfig, ProtocolContractsConfig } from '../config/elysiumConfig';
import { ERC20_ABI, SNIPETECH_ROUTER_ABI, SNIPETECH_STAKING_ABI } from '../contracts/abis';

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, cb: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
    };
  }
}

export interface WalletTxLog {
  id: string;
  hash: string;
  action: string;
  pair: string;
  amount: string;
  status: 'Confirmed' | 'Pending' | 'Simulated';
  timestamp: string;
  explorerUrl?: string;
}

export function useElysiumWallet(
  activeNetworkId: ChainNetworkConfig['id'],
  contracts: ProtocolContractsConfig
) {
  const network = ELYSIUM_NETWORKS[activeNetworkId];

  const [address, setAddress] = useState<string | null>(null);
  const [connectedChainId, setConnectedChainId] = useState<number | null>(null);
  const [hypeBalance, setHypeBalance] = useState<string>('0.0000');
  const [snipetechBalance, setSnipetechBalance] = useState<string>('0.00');
  const [stakedAmount, setStakedAmount] = useState<string>('0.00');
  const [pendingHypeRewards, setPendingHypeRewards] = useState<string>('0.0000');

  const [liveBlockNumber, setLiveBlockNumber] = useState<number | null>(null);
  const [gasGwei, setGasGwei] = useState<string>('0.05');
  const [rpcOnline, setRpcOnline] = useState<boolean>(false);

  const [isConnecting, setIsConnecting] = useState(false);
  const [txPending, setTxPending] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [txLogs, setTxLogs] = useState<WalletTxLog[]>([]);

  const fetchRpcTelemetry = useCallback(async () => {
    try {
      const rpc = new JsonRpcProvider(network.rpcUrl, {
        chainId: network.chainId,
        name: network.name,
      });
      const [blockNum, feeData] = await Promise.all([
        rpc.getBlockNumber(),
        rpc.getFeeData(),
      ]);
      setLiveBlockNumber(blockNum);
      if (feeData.gasPrice) {
        const gwei = Number(formatUnits(feeData.gasPrice, 'gwei'));
        setGasGwei(gwei < 0.001 ? '<0.001' : gwei.toFixed(3));
      }
      setRpcOnline(true);
    } catch {
      setRpcOnline(false);
    }
  }, [network]);

  const refreshBalances = useCallback(
    async (userAddress: string) => {
      try {
        const rpc = window.ethereum
          ? new BrowserProvider(window.ethereum)
          : new JsonRpcProvider(network.rpcUrl);

        const rawHype = await rpc.getBalance(userAddress);
        setHypeBalance(Number(formatEther(rawHype)).toFixed(4));

        try {
          const token = new Contract(contracts.snipetechToken, ERC20_ABI, rpc);
          const rawToken = await token.balanceOf(userAddress);
          setSnipetechBalance(Number(formatUnits(rawToken, 18)).toLocaleString(undefined, { maximumFractionDigits: 2 }));
        } catch {
          // Token contract may not be deployed on current RPC yet
        }

        try {
          const staking = new Contract(contracts.stakingVault, SNIPETECH_STAKING_ABI, rpc);
          const [rawStaked, rawRewards] = await Promise.all([
            staking.stakedBalance(userAddress),
            staking.pendingHypeRewards(userAddress),
          ]);
          setStakedAmount(Number(formatUnits(rawStaked, 18)).toLocaleString(undefined, { maximumFractionDigits: 2 }));
          setPendingHypeRewards(Number(formatEther(rawRewards)).toFixed(4));
        } catch {
          // Staking contract may not be deployed yet
        }
      } catch {
        // Silent balance fallback
      }
    },
    [contracts.snipetechToken, contracts.stakingVault, network.rpcUrl]
  );

  useEffect(() => {
    fetchRpcTelemetry();
    const interval = setInterval(fetchRpcTelemetry, 12000);
    return () => clearInterval(interval);
  }, [fetchRpcTelemetry]);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? (accounts as string[]) : [];
      if (list.length > 0) {
        setAddress(list[0]);
        refreshBalances(list[0]);
      } else {
        setAddress(null);
        setHypeBalance('0.0000');
        setSnipetechBalance('0.00');
      }
    };

    const handleChainChanged = (hexChain: unknown) => {
      if (typeof hexChain === 'string') {
        setConnectedChainId(parseInt(hexChain, 16));
      }
    };

    window.ethereum.on?.('accountsChanged', handleAccountsChanged);
    window.ethereum.on?.('chainChanged', handleChainChanged);

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [refreshBalances]);

  const switchOrAddNetwork = useCallback(async (target: ChainNetworkConfig) => {
    if (!window.ethereum) {
      setLastError('No EIP-1193 wallet detected. Install MetaMask or Rabby to sign Elysium transactions.');
      return false;
    }
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: target.chainIdHex }],
      });
      setConnectedChainId(target.chainId);
      setLastError(null);
      return true;
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: target.chainIdHex,
                chainName: target.name,
                nativeCurrency: target.nativeCurrency,
                rpcUrls: [target.rpcUrl],
                blockExplorerUrls: [target.explorerUrl],
              },
            ],
          });
          setConnectedChainId(target.chainId);
          setLastError(null);
          return true;
        } catch (addErr: unknown) {
          setLastError((addErr as Error)?.message || 'Failed to add Elysium network.');
          return false;
        }
      }
      setLastError((err as Error)?.message || 'Failed to switch network.');
      return false;
    }
  }, []);

  const connectWallet = useCallback(async () => {
    setLastError(null);
    if (!window.ethereum) {
      setLastError('No Web3 wallet extension found. Please install MetaMask or Rabby to connect.');
      return;
    }
    setIsConnecting(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = (await provider.send('eth_requestAccounts', [])) as string[];
      if (accounts.length > 0) {
        setAddress(accounts[0]);
        const net = await provider.getNetwork();
        setConnectedChainId(Number(net.chainId));
        if (Number(net.chainId) !== network.chainId) {
          await switchOrAddNetwork(network);
        }
        await refreshBalances(accounts[0]);
      }
    } catch (err: unknown) {
      setLastError((err as Error)?.message || 'Wallet connection rejected.');
    } finally {
      setIsConnecting(false);
    }
  }, [network, refreshBalances, switchOrAddNetwork]);

  const disconnectWallet = useCallback(() => {
    setAddress(null);
    setConnectedChainId(null);
    setHypeBalance('0.0000');
    setSnipetechBalance('0.00');
    setStakedAmount('0.00');
    setPendingHypeRewards('0.0000');
  }, []);

  const appendLog = useCallback(
    (entry: Omit<WalletTxLog, 'id' | 'timestamp' | 'explorerUrl'>) => {
      const explorerUrl = entry.hash.startsWith('0x') && entry.status !== 'Simulated'
        ? `${network.explorerUrl}/tx/${entry.hash}`
        : undefined;
      setTxLogs((prev) => [
        {
          ...entry,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          explorerUrl,
        },
        ...prev,
      ]);
    },
    [network.explorerUrl]
  );

  const executeSnipeOrSwap = useCallback(
    async (params: {
      side: 'BUY' | 'SELL';
      tokenAddress: string;
      tokenSymbol: string;
      amountIn: string;
      minOut: string;
      antiMev: boolean;
    }) => {
      setLastError(null);
      if (!address || !window.ethereum) {
        setLastError('Connect an Elysium-compatible wallet first to broadcast on-chain.');
        return { ok: false };
      }

      setTxPending(true);
      try {
        const provider = new BrowserProvider(window.ethereum);
        const net = await provider.getNetwork();
        if (Number(net.chainId) !== network.chainId) {
          const switched = await switchOrAddNetwork(network);
          if (!switched) {
            setTxPending(false);
            return { ok: false };
          }
        }
        const signer = await provider.getSigner();
        const router = new Contract(contracts.sniperRouter, SNIPETECH_ROUTER_ABI, signer);
        const deadline = Math.floor(Date.now() / 1000) + 300;

        let tx;
        if (params.side === 'BUY') {
          tx = await router.snipeExactHypeForTokens(
            params.tokenAddress,
            parseUnits(params.minOut || '0', 18),
            deadline,
            params.antiMev,
            { value: parseEther(params.amountIn) }
          );
        } else {
          const token = new Contract(params.tokenAddress, ERC20_ABI, signer);
          const parsedIn = parseUnits(params.amountIn, 18);
          const currentAllowance: bigint = await token.allowance(address, contracts.sniperRouter);
          if (currentAllowance < parsedIn) {
            const approveTx = await token.approve(contracts.sniperRouter, parsedIn);
            await approveTx.wait();
          }
          tx = await router.sellTokensForExactHype(
            params.tokenAddress,
            parsedIn,
            parseEther(params.minOut || '0'),
            deadline
          );
        }

        appendLog({
          hash: tx.hash,
          action: params.side === 'BUY' ? 'Snipe Buy' : 'Market Sell',
          pair: `${params.tokenSymbol} / HYPE`,
          amount: `${params.amountIn} ${params.side === 'BUY' ? 'HYPE' : params.tokenSymbol}`,
          status: 'Pending',
        });

        await tx.wait();
        await refreshBalances(address);

        setTxLogs((prev) =>
          prev.map((item) => (item.hash === tx.hash ? { ...item, status: 'Confirmed' } : item))
        );
        return { ok: true, hash: tx.hash };
      } catch (err: unknown) {
        const message = (err as { shortMessage?: string; message?: string })?.shortMessage ||
          (err as Error)?.message ||
          'Transaction reverted or rejected.';
        setLastError(message);
        return { ok: false, error: message };
      } finally {
        setTxPending(false);
      }
    },
    [address, appendLog, contracts.sniperRouter, network, refreshBalances, switchOrAddNetwork]
  );

  const executeStakingAction = useCallback(
    async (action: 'APPROVE' | 'STAKE' | 'UNSTAKE' | 'CLAIM', amount?: string) => {
      setLastError(null);
      if (!address || !window.ethereum) {
        setLastError('Connect your wallet to interact with the SnipeTech HYPE Staking Vault.');
        return { ok: false };
      }
      setTxPending(true);
      try {
        const provider = new BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const staking = new Contract(contracts.stakingVault, SNIPETECH_STAKING_ABI, signer);

        let tx;
        if (action === 'APPROVE') {
          const token = new Contract(contracts.snipetechToken, ERC20_ABI, signer);
          tx = await token.approve(contracts.stakingVault, parseUnits(amount || '1000000000', 18));
        } else if (action === 'STAKE') {
          tx = await staking.stake(parseUnits(amount || '0', 18));
        } else if (action === 'UNSTAKE') {
          tx = await staking.unstake(parseUnits(amount || '0', 18));
        } else {
          tx = await staking.claimHypeRewards();
        }

        appendLog({
          hash: tx.hash,
          action:
            action === 'APPROVE'
              ? 'Approve SNIPETECH'
              : action === 'STAKE'
              ? 'Stake SNIPETECH'
              : action === 'UNSTAKE'
              ? 'Unstake SNIPETECH'
              : 'Claim HYPE Rewards',
          pair: 'SNIPETECH / HYPE Vault',
          amount: action === 'CLAIM' ? `${pendingHypeRewards} HYPE` : `${amount || '0'} SNIPETECH`,
          status: 'Confirmed',
        });

        await tx.wait();
        await refreshBalances(address);
        return { ok: true, hash: tx.hash };
      } catch (err: unknown) {
        const message = (err as { shortMessage?: string; message?: string })?.shortMessage ||
          (err as Error)?.message ||
          'Staking transaction failed.';
        setLastError(message);
        return { ok: false, error: message };
      } finally {
        setTxPending(false);
      }
    },
    [address, appendLog, contracts.snipetechToken, contracts.stakingVault, pendingHypeRewards, refreshBalances]
  );

  return {
    network,
    address,
    connectedChainId,
    isWrongNetwork: connectedChainId !== null && connectedChainId !== network.chainId,
    hypeBalance,
    snipetechBalance,
    stakedAmount,
    pendingHypeRewards,
    liveBlockNumber,
    gasGwei,
    rpcOnline,
    isConnecting,
    txPending,
    lastError,
    setLastError,
    txLogs,
    appendLog,
    connectWallet,
    disconnectWallet,
    switchOrAddNetwork,
    executeSnipeOrSwap,
    executeStakingAction,
    refreshBalances,
  };
}
