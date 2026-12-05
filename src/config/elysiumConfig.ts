export interface ChainNetworkConfig {
  id: 'elysium-mainnet' | 'elysium-testnet' | 'hyperevm-mainnet';
  name: string;
  chainId: number;
  chainIdHex: string;
  rpcUrl: string;
  explorerUrl: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  settlementLayer: string;
}

export const ELYSIUM_NETWORKS: Record<ChainNetworkConfig['id'], ChainNetworkConfig> = {
  'elysium-mainnet': {
    id: 'elysium-mainnet',
    name: 'Elysium Chain',
    chainId: 99901,
    chainIdHex: '0x1863d',
    rpcUrl: 'https://rpc.elysium.kinetiq.xyz',
    explorerUrl: 'https://elysium.kinetiq.xyz/explorer',
    nativeCurrency: {
      name: 'HYPE',
      symbol: 'HYPE',
      decimals: 18,
    },
    settlementLayer: 'HyperEVM L1 Settlement',
  },
  'elysium-testnet': {
    id: 'elysium-testnet',
    name: 'Elysium Testnet',
    chainId: 99801,
    chainIdHex: '0x185d9',
    rpcUrl: 'https://rpc-testnet.elysium.kinetiq.xyz',
    explorerUrl: 'https://testnet.elysium.kinetiq.xyz/explorer',
    nativeCurrency: {
      name: 'HYPE',
      symbol: 'HYPE',
      decimals: 18,
    },
    settlementLayer: 'HyperEVM Testnet',
  },
  'hyperevm-mainnet': {
    id: 'hyperevm-mainnet',
    name: 'HyperEVM',
    chainId: 999,
    chainIdHex: '0x3e7',
    rpcUrl: 'https://rpc.hyperliquid.xyz/evm',
    explorerUrl: 'https://www.purrsec.com',
    nativeCurrency: {
      name: 'HYPE',
      symbol: 'HYPE',
      decimals: 18,
    },
    settlementLayer: 'Hyperliquid L1',
  },
};

export interface ProtocolContractsConfig {
  snipetechToken: string;
  sniperRouter: string;
  stakingVault: string;
  montraPoolManager: string;
  whypeAddress: string;
  poolId: string;
}

export interface SiteSocialConfig {
  xUrl: string;
  xHandle: string;
  telegramUrl: string;
  telegramHandle: string;
  montraMarketLaunchUrl: string;
}

export const INITIAL_DEPLOYMENT_ADDRESSES: ProtocolContractsConfig = {
  snipetechToken: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
  sniperRouter: '0x3fC91A3afd70395Cd496C647d5a6CC9D4B2b7FAD',
  stakingVault: '0x881D40237659C251811CEC9c364ef91dC08D300C',
  montraPoolManager: '0x1F98431c8aD98523631AE4a59f267346ea31F984',
  whypeAddress: '0x5555555555555555555555555555555555555555',
  poolId: '0x9a4f8c1e2d3b4a59687766554433221100ffeeddccbbaa998877665544332211',
};

/**
 * Replace your X and Telegram links here (or update live in the Config tab of the Wallet modal).
 */
export const DEFAULT_SOCIALS: SiteSocialConfig = {
  xUrl: 'https://x.com/snipetech_elysium',
  xHandle: 'snipetech_elysium',
  telegramUrl: 'https://t.me/snipetech_elysium',
  telegramHandle: 'snipetech_elysium',
  montraMarketLaunchUrl: 'https://montramarkets.xyz/',
};

export const SNIPETECH_LOGO_URL = '/src/assets/images/snipetech_logo.png';

export interface MarketPairItem {
  id: string;
  symbol: string;
  name: string;
  address: string;
  quote: 'HYPE' | 'SNIPETECH';
  venue: 'MontraMarkets v4' | 'ElysiumSwap';
  priceUsd: number;
  priceQuote: number;
  ch5m: number;
  ch1h: number;
  ch6h: number;
  ch24h: number;
  volume24hUsd: number;
  liquidityUsd: number;
  liquidityHype: number;
  marketCapUsd: number;
  fdvUsd: number;
  txns24h: number;
  buys24h: number;
  sells24h: number;
  ageLabel: string;
  createdAtSec: number;
  graduated: boolean;
  progress: number;
  official?: boolean;
  buyTax: number;
  sellTax: number;
  creator: string;
  poolId: string;
  supply: number;
}

const NOW_SEC = Math.floor(Date.now() / 1000);

export const ELYSIUM_MARKET_PAIRS: MarketPairItem[] = [
  {
    id: 'snipetech-hype',
    symbol: 'SNIPETECH',
    name: 'SnipeTech Protocol',
    address: INITIAL_DEPLOYMENT_ADDRESSES.snipetechToken,
    quote: 'HYPE',
    venue: 'MontraMarkets v4',
    priceUsd: 0.0348,
    priceQuote: 0.00142,
    ch5m: 4.2,
    ch1h: 14.8,
    ch6h: 29.4,
    ch24h: 48.6,
    volume24hUsd: 1575105,
    liquidityUsd: 451290,
    liquidityHype: 18420,
    marketCapUsd: 34800000,
    fdvUsd: 34800000,
    txns24h: 6412,
    buys24h: 4190,
    sells24h: 2222,
    ageLabel: '12m',
    createdAtSec: NOW_SEC - 720,
    graduated: true,
    progress: 1,
    official: true,
    buyTax: 0,
    sellTax: 0,
    creator: '0x311d209fe9b7e7ebfc36cd9dd03c3cf6cf79a8bd',
    poolId: INITIAL_DEPLOYMENT_ADDRESSES.poolId,
    supply: 1_000_000_000,
  },
  {
    id: 'montra-hype',
    symbol: 'MONTRA',
    name: 'Montra Markets',
    address: '0xa4b290c1e37f41b8801c2d90f3b842e189c104e2',
    quote: 'HYPE',
    venue: 'MontraMarkets v4',
    priceUsd: 0.219,
    priceQuote: 0.00894,
    ch5m: 1.1,
    ch1h: 6.4,
    ch6h: 12.9,
    ch24h: 19.4,
    volume24hUsd: 3638250,
    liquidityUsd: 1276450,
    liquidityHype: 52100,
    marketCapUsd: 219000000,
    fdvUsd: 219000000,
    txns24h: 14280,
    buys24h: 8420,
    sells24h: 5860,
    ageLabel: '14d',
    createdAtSec: NOW_SEC - 14 * 86400,
    graduated: true,
    progress: 1,
    official: true,
    buyTax: 0,
    sellTax: 0,
    creator: '0x7ed598bcef8bd9edd8c97a195c6d13f40801ec7e',
    poolId: '0x4b1288cc092341a019283746556473829100aabbccddeeff1122334455667788',
    supply: 1_000_000_000,
  },
  {
    id: 'hyperguard-hype',
    symbol: 'HGUARD',
    name: 'HyperGuard MEV Relay',
    address: '0x6b4129a0cd53e7721fb890c1e443a990df128b3c',
    quote: 'HYPE',
    venue: 'MontraMarkets v4',
    priceUsd: 0.0167,
    priceQuote: 0.00068,
    ch5m: 12.4,
    ch1h: 34.2,
    ch6h: 68.5,
    ch24h: 112.8,
    volume24hUsd: 830550,
    liquidityUsd: 132545,
    liquidityHype: 5410,
    marketCapUsd: 4175000,
    fdvUsd: 4175000,
    txns24h: 2190,
    buys24h: 1580,
    sells24h: 610,
    ageLabel: '18m',
    createdAtSec: NOW_SEC - 1080,
    graduated: true,
    progress: 1,
    buyTax: 0,
    sellTax: 0,
    creator: '0xe5e702641ea86f4ae6cc3cdaed2b886f976be044',
    poolId: '0x7c8912aa3411223344556677889900aabbccddeeff0011223344556677889900',
    supply: 250_000_000,
  },
  {
    id: 'khype-hype',
    symbol: 'KHYPE',
    name: 'Kinetiq Staked HYPE',
    address: '0x91c8f02d4b63e11a70d9e4c518b662e30a9c112b',
    quote: 'HYPE',
    venue: 'ElysiumSwap',
    priceUsd: 25.09,
    priceQuote: 1.024,
    ch5m: 0.2,
    ch1h: 0.8,
    ch6h: 1.9,
    ch24h: 3.1,
    volume24hUsd: 10094000,
    liquidityUsd: 4753000,
    liquidityHype: 194000,
    marketCapUsd: 485000000,
    fdvUsd: 485000000,
    txns24h: 9810,
    buys24h: 5340,
    sells24h: 4470,
    ageLabel: '42d',
    createdAtSec: NOW_SEC - 42 * 86400,
    graduated: true,
    progress: 1,
    official: true,
    buyTax: 0,
    sellTax: 0,
    creator: '0x8876789976decbfcbbbe364623c63652db8c0904',
    poolId: '0x1a2b3c4d5e6f7788990011223344556677889900aabbccddeeff112233445566',
    supply: 19_330_000,
  },
  {
    id: 'eperp-hype',
    symbol: 'EPERP',
    name: 'Elysium Perps Engine',
    address: '0x2d7e8f991ab44c2e1980d7af3c21b899e014d55a',
    quote: 'HYPE',
    venue: 'MontraMarkets v4',
    priceUsd: 0.101,
    priceQuote: 0.00412,
    ch5m: -1.4,
    ch1h: -2.8,
    ch6h: -4.1,
    ch24h: -6.2,
    volume24hUsd: 532875,
    liquidityUsd: 241080,
    liquidityHype: 9840,
    marketCapUsd: 10100000,
    fdvUsd: 10100000,
    txns24h: 1480,
    buys24h: 620,
    sells24h: 860,
    ageLabel: '3h',
    createdAtSec: NOW_SEC - 10800,
    graduated: true,
    progress: 1,
    buyTax: 0,
    sellTax: 0,
    creator: '0x8dc178efb8111bb0973dd9d722ebeff267c98f94',
    poolId: '0x5566778899aabbccddeeff00112233445566778899aabbccddeeff0011223344',
    supply: 100_000_000,
  },
  {
    id: 'elyvault-hype',
    symbol: 'EVAULT',
    name: 'Elysium Yield Vault',
    address: '0x9f3312b401e84cc7100238a1b44820c99402e77d',
    quote: 'HYPE',
    venue: 'MontraMarkets v4',
    priceUsd: 0.0092,
    priceQuote: 0.000375,
    ch5m: 6.7,
    ch1h: 21.5,
    ch6h: 44.0,
    ch24h: 82.1,
    volume24hUsd: 418900,
    liquidityUsd: 98400,
    liquidityHype: 4016,
    marketCapUsd: 2300000,
    fdvUsd: 2300000,
    txns24h: 1120,
    buys24h: 810,
    sells24h: 310,
    ageLabel: '44m',
    createdAtSec: NOW_SEC - 2640,
    graduated: true,
    progress: 1,
    buyTax: 0,
    sellTax: 0,
    creator: '0x31f8b77290d124e76c9023f11a4409b8c2e17019',
    poolId: '0x223344556677889900aabbccddeeff11223344556677889900aabbccddeeff11',
    supply: 250_000_000,
  },
];

const STORAGE_CONTRACTS_KEY = 'snipetech_elysium_contracts_v1';
const STORAGE_SOCIALS_KEY = 'snipetech_elysium_socials_v1';

export function loadSavedContracts(): ProtocolContractsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONTRACTS_KEY);
    if (!raw) return INITIAL_DEPLOYMENT_ADDRESSES;
    return { ...INITIAL_DEPLOYMENT_ADDRESSES, ...JSON.parse(raw) };
  } catch {
    return INITIAL_DEPLOYMENT_ADDRESSES;
  }
}

export function saveContractsConfig(cfg: ProtocolContractsConfig): void {
  try {
    localStorage.setItem(STORAGE_CONTRACTS_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function loadSavedSocials(): SiteSocialConfig {
  try {
    const raw = localStorage.getItem(STORAGE_SOCIALS_KEY);
    if (!raw) return DEFAULT_SOCIALS;
    return { ...DEFAULT_SOCIALS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SOCIALS;
  }
}

export function saveSocialsConfig(cfg: SiteSocialConfig): void {
  try {
    localStorage.setItem(STORAGE_SOCIALS_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}
