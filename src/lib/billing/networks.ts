// Blockchains and stablecoins the direct crypto gateway supports. Client-safe.
// Contract addresses and decimals were checked against each chain (symbol()/decimals()).

export type ChainKind = "evm" | "tron" | "solana";
export type TokenSymbol = "USDT" | "USDC";
export const TOKENS: TokenSymbol[] = ["USDT", "USDC"];

export interface TokenInfo {
  contract: string;
  decimals: number;
}

export interface NetworkInfo {
  id: string;
  name: string;
  /** Short standard name people see in wallets/exchanges, e.g. "TRC20". */
  standard: string;
  kind: ChainKind;
  explorerTx: string; // prefix; tx hash is appended
  defaultRpc: string;
  defaultConfirmations: number;
  /** Max blocks per eth_getLogs call (public RPCs limit ranges). */
  logChunk?: number;
  tokens: Partial<Record<TokenSymbol, TokenInfo>>;
}

export const NETWORKS: NetworkInfo[] = [
  {
    id: "tron",
    name: "Tron",
    standard: "TRC20",
    kind: "tron",
    explorerTx: "https://tronscan.org/#/transaction/",
    defaultRpc: "https://api.trongrid.io",
    defaultConfirmations: 1,
    tokens: { USDT: { contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", decimals: 6 } },
  },
  {
    id: "ethereum",
    name: "Ethereum",
    standard: "ERC20",
    kind: "evm",
    explorerTx: "https://etherscan.io/tx/",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    defaultConfirmations: 6,
    logChunk: 1000,
    tokens: {
      USDT: { contract: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
      USDC: { contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
    },
  },
  {
    id: "bsc",
    name: "BNB Smart Chain",
    standard: "BEP20",
    kind: "evm",
    explorerTx: "https://bscscan.com/tx/",
    defaultRpc: "https://bsc-rpc.publicnode.com",
    defaultConfirmations: 15,
    logChunk: 2000,
    tokens: {
      USDT: { contract: "0x55d398326f99059fF775485246999027B3197955", decimals: 18 },
      USDC: { contract: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
    },
  },
  {
    id: "polygon",
    name: "Polygon",
    standard: "Polygon",
    kind: "evm",
    explorerTx: "https://polygonscan.com/tx/",
    defaultRpc: "https://polygon-bor-rpc.publicnode.com",
    defaultConfirmations: 30,
    logChunk: 2000,
    tokens: {
      USDT: { contract: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
      USDC: { contract: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
    },
  },
  {
    id: "arbitrum",
    name: "Arbitrum One",
    standard: "Arbitrum",
    kind: "evm",
    explorerTx: "https://arbiscan.io/tx/",
    defaultRpc: "https://arbitrum-one-rpc.publicnode.com",
    defaultConfirmations: 20,
    logChunk: 10000,
    tokens: {
      USDT: { contract: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
      USDC: { contract: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
    },
  },
  {
    id: "base",
    name: "Base",
    standard: "Base",
    kind: "evm",
    explorerTx: "https://basescan.org/tx/",
    defaultRpc: "https://base-rpc.publicnode.com",
    defaultConfirmations: 20,
    logChunk: 2000,
    tokens: { USDC: { contract: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 } },
  },
  {
    id: "optimism",
    name: "Optimism",
    standard: "Optimism",
    kind: "evm",
    explorerTx: "https://optimistic.etherscan.io/tx/",
    defaultRpc: "https://optimism-rpc.publicnode.com",
    defaultConfirmations: 20,
    logChunk: 2000,
    tokens: {
      USDT: { contract: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
      USDC: { contract: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
    },
  },
  {
    id: "avalanche",
    name: "Avalanche C-Chain",
    standard: "AVAX C-Chain",
    kind: "evm",
    explorerTx: "https://snowtrace.io/tx/",
    defaultRpc: "https://avalanche-c-chain-rpc.publicnode.com",
    defaultConfirmations: 10,
    logChunk: 2000,
    tokens: {
      USDT: { contract: "0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7", decimals: 6 },
      USDC: { contract: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E", decimals: 6 },
    },
  },
  {
    id: "solana",
    name: "Solana",
    standard: "SPL",
    kind: "solana",
    explorerTx: "https://solscan.io/tx/",
    defaultRpc: "https://api.mainnet-beta.solana.com",
    defaultConfirmations: 1, // uses "finalized" commitment
    tokens: {
      USDT: { contract: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", decimals: 6 },
      USDC: { contract: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6 },
    },
  },
];

export const networkById = (id: string) => NETWORKS.find((n) => n.id === id);

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]+$/;

/** Format check for a receiving address (the Tron checksum is verified on the server too). */
export function looksLikeAddress(kind: ChainKind, address: string): boolean {
  if (kind === "evm") return /^0x[0-9a-fA-F]{40}$/.test(address);
  if (kind === "tron") return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address);
  return BASE58.test(address) && address.length >= 32 && address.length <= 44;
}
