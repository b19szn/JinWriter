"use client";

import { useState, useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Copy,
  CheckCircle2,
  Timer,
  QrCode,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  AlertTriangle,
  Clock,
  Zap,
  Wallet,
  Shield,
  TrendingUp,
  Search,
  Settings,
  Plus,
} from "lucide-react";

/* ── Coin definitions ─────────────────────────────────────────────── */
interface Coin {
  id: string;
  name: string;
  symbol: string;
  network: string;
  color: string;
  icon: string;
  address: string;
  confirmations: number;
  explorerUrl: string;
  minAmount: number;
}

const COINS: Coin[] = [
  { id: "usdt-trc20", name: "Tether", symbol: "USDT", network: "TRC-20", color: "#26A17B", icon: "₮", address: "TXqH5uBd6xZ3b5Y8GnQ4oNk9H3cZWPt7jn", confirmations: 19, explorerUrl: "https://tronscan.org/#/transaction/", minAmount: 5 },
  { id: "usdt-erc20", name: "Tether", symbol: "USDT", network: "ERC-20", color: "#26A17B", icon: "₮", address: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18", confirmations: 12, explorerUrl: "https://etherscan.io/tx/", minAmount: 10 },
  { id: "usdt-bep20", name: "Tether", symbol: "USDT", network: "BEP-20", color: "#26A17B", icon: "₮", address: "0xBe0eB53F46cd790Cd13851d5EFf43D12404d33E8", confirmations: 15, explorerUrl: "https://bscscan.com/tx/", minAmount: 5 },
  { id: "btc", name: "Bitcoin", symbol: "BTC", network: "Bitcoin", color: "#F7931A", icon: "₿", address: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh", confirmations: 3, explorerUrl: "https://mempool.space/tx/", minAmount: 0.0001 },
  { id: "eth", name: "Ethereum", symbol: "ETH", network: "ERC-20", color: "#627EEA", icon: "Ξ", address: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18", confirmations: 12, explorerUrl: "https://etherscan.io/tx/", minAmount: 0.005 },
  { id: "bnb", name: "BNB", symbol: "BNB", network: "BEP-20", color: "#F0B90B", icon: "◆", address: "0xBe0eB53F46cd790Cd13851d5EFf43D12404d33E8", confirmations: 15, explorerUrl: "https://bscscan.com/tx/", minAmount: 0.01 },
  { id: "sol", name: "Solana", symbol: "SOL", network: "Solana", color: "#9945FF", icon: "◎", address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", confirmations: 1, explorerUrl: "https://solscan.io/tx/", minAmount: 0.1 },
  { id: "ltc", name: "Litecoin", symbol: "LTC", network: "Litecoin", color: "#345D9D", icon: "Ł", address: "ltc1qhfj5gtrv58hl4r3e5dy3vr5lx3520y90vpfyv5", confirmations: 6, explorerUrl: "https://blockchair.com/litecoin/transaction/", minAmount: 0.01 },
  { id: "doge", name: "Dogecoin", symbol: "DOGE", network: "Dogecoin", color: "#C2A633", icon: "Ð", address: "D8vFz4p1L37jdg47HXKtSujChhP5gEGEJn", confirmations: 40, explorerUrl: "https://blockchair.com/dogecoin/transaction/", minAmount: 10 },
  { id: "trx", name: "TRON", symbol: "TRX", network: "TRC-20", color: "#EF0027", icon: "◈", address: "TXqH5uBd6xZ3b5Y8GnQ4oNk9H3cZWPt7jn", confirmations: 19, explorerUrl: "https://tronscan.org/#/transaction/", minAmount: 10 },
];

/* ── Transaction types ────────────────────────────────────────────── */
type TxStatus = "pending" | "confirming" | "completed" | "expired" | "failed";

interface Transaction {
  id: string;
  coin: string;
  network: string;
  amount: number;
  usdValue: number;
  fromAddress: string;
  txHash: string;
  status: TxStatus;
  confirmations: number;
  requiredConfirmations: number;
  createdAt: string;
  plan: string;
  user: string;
}

/* ── QR Code Generator (pure CSS/SVG) ─────────────────────────────── */
function QRCodeDisplay({ value, size = 200, coinSymbol }: { value: string; size?: number; coinSymbol?: string }) {
  // Build a proper crypto URI for scanning (e.g., bitcoin:address, ethereum:address)
  const getCryptoUri = () => {
    if (!coinSymbol) return value;
    const uriMap: Record<string, string> = {
      BTC: `bitcoin:${value}`,
      ETH: `ethereum:${value}`,
      LTC: `litecoin:${value}`,
      DOGE: `dogecoin:${value}`,
    };
    return uriMap[coinSymbol] || value;
  };

  return (
    <div className="relative rounded-2xl overflow-hidden bg-white p-4 shadow-2xl shadow-black/40">
      <QRCodeSVG
        value={getCryptoUri()}
        size={size}
        bgColor="#ffffff"
        fgColor="#0f0f1a"
        level="H"
        marginSize={0}
        imageSettings={{
          src: "",
          height: 0,
          width: 0,
          excavate: true,
        }}
      />
      {/* Center logo overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg border-[3px] border-white">
          <Shield size={17} className="text-white" />
        </div>
      </div>
    </div>
  );
}

/* ── Countdown Timer Hook ─────────────────────────────────────────── */
function useCountdown(initialSeconds: number) {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [totalSeconds, setTotalSeconds] = useState(initialSeconds);
  const intervalRef = useRef<ReturnType<typeof setInterval>>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const reset = (newSeconds: number) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setTimeLeft(newSeconds);
    setTotalSeconds(newSeconds);
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const pct = totalSeconds > 0 ? (timeLeft / totalSeconds) * 100 : 0;

  return { timeLeft, mins, secs, pct, reset, expired: timeLeft <= 0, totalSeconds };
}

/* ── Main Component ───────────────────────────────────────────────── */
export default function AdminCryptoGateway() {
  const [activeTab, setActiveTab] = useState<"gateway" | "transactions" | "wallets">("gateway");
  const [selectedCoin, setSelectedCoin] = useState(COINS[0]);
  const [showCoinDropdown, setShowCoinDropdown] = useState(false);
  const [amount, setAmount] = useState("29.00");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [paymentCreated, setPaymentCreated] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [timerMinutes, setTimerMinutes] = useState(25);

  const countdown = useCountdown(timerMinutes * 60);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const copyAddress = () => {
    navigator.clipboard.writeText(selectedCoin.address);
    triggerToast("Wallet address copied to clipboard!");
  };

  const createPayment = () => {
    setPaymentCreated(true);
    countdown.reset(timerMinutes * 60);
    triggerToast(`Payment invoice created for ${amount} USD via ${selectedCoin.symbol} — ${timerMinutes} min window`);
  };

  // Sample transactions
  const [transactions] = useState<Transaction[]>([
    { id: "TX-001", coin: "USDT", network: "TRC-20", amount: 29, usdValue: 29, fromAddress: "TQn9Y...k4Rt5", txHash: "a7f2e...9b3d1", status: "completed", confirmations: 19, requiredConfirmations: 19, createdAt: "2 min ago", plan: "Pro Writer", user: "Dr. Aris Thorne" },
    { id: "TX-002", coin: "BTC", network: "Bitcoin", amount: 0.00045, usdValue: 29, fromAddress: "bc1q7...xp4m2", txHash: "e8c1a...4f7b2", status: "confirming", confirmations: 1, requiredConfirmations: 3, createdAt: "8 min ago", plan: "Pro Writer", user: "Elena Rostova" },
    { id: "TX-003", coin: "ETH", network: "ERC-20", amount: 0.0112, usdValue: 29, fromAddress: "0x3f8...a91c4", txHash: "b5d9c...2e8f3", status: "pending", confirmations: 0, requiredConfirmations: 12, createdAt: "12 min ago", plan: "Starter", user: "Marcus Vance" },
    { id: "TX-004", coin: "SOL", network: "Solana", amount: 0.19, usdValue: 29, fromAddress: "7xKXt...AsU", txHash: "c4e2b...7a1d9", status: "completed", confirmations: 1, requiredConfirmations: 1, createdAt: "1 hour ago", plan: "Agency", user: "Shezan Mahmud" },
    { id: "TX-005", coin: "USDT", network: "BEP-20", amount: 15, usdValue: 15, fromAddress: "0xBe0...33E8", txHash: "f1a3d...8c2e5", status: "expired", confirmations: 0, requiredConfirmations: 15, createdAt: "3 hours ago", plan: "Starter", user: "Sarah Jenkins" },
    { id: "TX-006", coin: "BNB", network: "BEP-20", amount: 0.048, usdValue: 29, fromAddress: "0x5aB...d2F1", txHash: "d7b4f...1e9a6", status: "completed", confirmations: 15, requiredConfirmations: 15, createdAt: "5 hours ago", plan: "Pro Writer", user: "Alex Rivera" },
  ]);

  const filteredTx = transactions.filter((tx) => {
    const matchesSearch = tx.user.toLowerCase().includes(searchQuery.toLowerCase()) || tx.id.toLowerCase().includes(searchQuery.toLowerCase()) || tx.coin.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || tx.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusColors: Record<TxStatus, { bg: string; text: string; dot: string }> = {
    pending: { bg: "bg-amber-500/10 border-amber-500/20", text: "text-amber-400", dot: "bg-amber-400 animate-pulse" },
    confirming: { bg: "bg-blue-500/10 border-blue-500/20", text: "text-blue-400", dot: "bg-blue-400 animate-pulse" },
    completed: { bg: "bg-emerald-500/10 border-emerald-500/20", text: "text-emerald-400", dot: "bg-emerald-400" },
    expired: { bg: "bg-zinc-500/10 border-zinc-500/20", text: "text-zinc-400", dot: "bg-zinc-500" },
    failed: { bg: "bg-red-500/10 border-red-500/20", text: "text-red-400", dot: "bg-red-400" },
  };

  return (
    <div className="space-y-6 text-zinc-100 animate-fade-in">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-violet-600 text-white px-4 py-3 shadow-2xl text-[13px] font-semibold">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Crypto Sub-Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full uppercase tracking-wider">
            Live
          </span>
          <span className="text-[11px] font-mono text-zinc-400 bg-[#141419] border border-[#1e1e28] px-3 py-1.5 rounded-lg">
            {COINS.length} Coins Active
          </span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111117] border border-[#1e1e28] w-fit">
        {[
          { id: "gateway", label: "Payment Gateway", icon: QrCode },
          { id: "transactions", label: "Transactions", icon: TrendingUp },
          { id: "wallets", label: "Wallet Config", icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[12.5px] font-bold transition-all ${
              activeTab === tab.id
                ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-[#181822]"
            }`}
          >
            <tab.icon size={14} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ═══════ TAB 1: PAYMENT GATEWAY ═══════ */}
      {activeTab === "gateway" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Left: Payment Configuration */}
          <div className="space-y-5">
            {/* Coin Selector */}
            <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-5 space-y-4">
              <h3 className="text-[14px] font-bold text-white flex items-center gap-2">
                <Wallet size={16} className="text-violet-400" />
                Select Cryptocurrency
              </h3>

              <div className="relative">
                <button
                  onClick={() => setShowCoinDropdown(!showCoinDropdown)}
                  className="w-full flex items-center justify-between p-3.5 rounded-xl border border-[#272730] bg-[#181820] hover:border-[#383840] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-[16px] font-black shadow-md"
                      style={{ backgroundColor: selectedCoin.color + "20", color: selectedCoin.color }}
                    >
                      {selectedCoin.icon}
                    </div>
                    <div className="text-left">
                      <p className="text-[13px] font-bold text-white">
                        {selectedCoin.symbol}
                        <span className="text-zinc-400 font-medium ml-1.5">{selectedCoin.name}</span>
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Network: {selectedCoin.network} · {selectedCoin.confirmations} confirmations
                      </p>
                    </div>
                  </div>
                  <ChevronDown size={16} className={`text-zinc-400 transition-transform ${showCoinDropdown ? "rotate-180" : ""}`} />
                </button>

                {/* Dropdown */}
                {showCoinDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-2 rounded-xl border border-[#272730] bg-[#141419] shadow-2xl z-30 max-h-[320px] overflow-y-auto custom-scrollbar">
                    {COINS.map((coin) => (
                      <button
                        key={coin.id}
                        onClick={() => { setSelectedCoin(coin); setShowCoinDropdown(false); setPaymentCreated(false); }}
                        className={`w-full flex items-center gap-3 p-3 hover:bg-[#1a1a24] transition-colors border-b border-[#1e1e28] last:border-0 ${
                          selectedCoin.id === coin.id ? "bg-violet-600/10" : ""
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[14px] font-black"
                          style={{ backgroundColor: coin.color + "20", color: coin.color }}
                        >
                          {coin.icon}
                        </div>
                        <div className="text-left flex-1">
                          <p className="text-[12.5px] font-bold text-white">
                            {coin.symbol}
                            <span className="text-zinc-400 font-medium ml-1">{coin.name}</span>
                          </p>
                          <p className="text-[10.5px] text-zinc-500">{coin.network}</p>
                        </div>
                        {selectedCoin.id === coin.id && (
                          <CheckCircle2 size={14} className="text-violet-400" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Amount Input */}
              <div className="space-y-2">
                <label className="text-[12px] font-semibold text-zinc-300">Payment Amount (USD)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-[14px]">$</span>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-[#272730] bg-[#181820] pl-9 pr-4 py-3 text-[16px] font-bold text-white focus:border-violet-500 focus:outline-none"
                    placeholder="0.00"
                  />
                </div>
                <div className="flex gap-2">
                  {["15.00", "29.00", "79.00", "149.00"].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setAmount(preset)}
                      className={`flex-1 py-1.5 rounded-lg text-[11.5px] font-bold transition-all ${
                        amount === preset
                          ? "bg-violet-600/20 text-violet-300 border border-violet-500/30"
                          : "bg-[#181820] text-zinc-400 border border-[#272730] hover:border-[#383840]"
                      }`}
                    >
                      ${preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Plan Selector */}
              <div className="space-y-2">
                <label className="text-[12px] font-semibold text-zinc-300">Linked Plan</label>
                <select className="w-full rounded-xl border border-[#272730] bg-[#181820] p-3 text-[13px] text-white font-semibold focus:outline-none cursor-pointer">
                  <option>Starter — $15/mo</option>
                  <option>Pro Writer — $29/mo</option>
                  <option>Agency — $79/mo</option>
                  <option>Custom Amount</option>
                </select>
              </div>

              {/* Timer Duration Selector */}
              <div className="space-y-2">
                <label className="text-[12px] font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Timer size={12} className="text-violet-400" />
                  Payment Window Duration
                </label>
                <div className="flex gap-2">
                  {[15, 20, 25, 30].map((min) => (
                    <button
                      key={min}
                      onClick={() => setTimerMinutes(min)}
                      className={`flex-1 py-2 rounded-lg text-[12px] font-bold transition-all ${
                        timerMinutes === min
                          ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-[#181820] text-zinc-400 border border-[#272730] hover:border-[#383840]"
                      }`}
                    >
                      {min} min
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={createPayment}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-[14px] font-bold text-white hover:from-violet-500 hover:to-indigo-500 transition-all shadow-lg shadow-violet-600/25"
              >
                <Zap size={16} />
                {paymentCreated ? "Regenerate Invoice" : "Generate Payment Invoice"}
              </button>
            </div>
          </div>

          {/* Right: Payment Display / QR Code */}
          <div className="space-y-5">
            {paymentCreated ? (
              <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
                {/* ── PROMINENT COUNTDOWN TIMER ── */}
                <div className={`rounded-2xl p-5 border transition-all ${
                  countdown.expired
                    ? "bg-red-500/[0.06] border-red-500/25"
                    : countdown.timeLeft < 120
                    ? "bg-red-500/[0.04] border-red-500/20 animate-pulse"
                    : countdown.timeLeft < 300
                    ? "bg-amber-500/[0.05] border-amber-500/20"
                    : "bg-emerald-500/[0.04] border-emerald-500/20"
                }`}>
                  <div className="flex items-center gap-5">
                    {/* Circular Progress Ring */}
                    <div className="relative flex-shrink-0">
                      <svg width="76" height="76" viewBox="0 0 76 76" className="-rotate-90">
                        {/* Background circle */}
                        <circle cx="38" cy="38" r="33" fill="none" stroke="#1e1e28" strokeWidth="5" />
                        {/* Progress circle */}
                        <circle
                          cx="38" cy="38" r="33"
                          fill="none"
                          strokeWidth="5"
                          strokeLinecap="round"
                          className={`transition-all duration-1000 ${
                            countdown.expired ? "stroke-red-500" : countdown.timeLeft < 300 ? "stroke-amber-500" : "stroke-emerald-500"
                          }`}
                          strokeDasharray={`${2 * Math.PI * 33}`}
                          strokeDashoffset={`${2 * Math.PI * 33 * (1 - countdown.pct / 100)}`}
                        />
                      </svg>
                      {/* Timer icon in center */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Timer
                          size={20}
                          className={`${
                            countdown.expired ? "text-red-400" : countdown.timeLeft < 300 ? "text-amber-400" : "text-emerald-400"
                          } ${countdown.timeLeft < 120 && !countdown.expired ? "animate-pulse" : ""}`}
                        />
                      </div>
                    </div>

                    {/* Timer Text */}
                    <div className="flex-1">
                      <p className={`text-[11px] font-bold uppercase tracking-wider ${
                        countdown.expired ? "text-red-400" : countdown.timeLeft < 300 ? "text-amber-400" : "text-zinc-400"
                      }`}>
                        {countdown.expired ? "⚠ Payment Window Expired" : countdown.timeLeft < 120 ? "⚡ Almost expired!" : "Payment Window Active"}
                      </p>
                      <p
                        className={`text-[36px] font-black font-mono tabular-nums tracking-wider leading-tight ${
                          countdown.expired
                            ? "text-red-400"
                            : countdown.timeLeft < 120
                            ? "text-red-400"
                            : countdown.timeLeft < 300
                            ? "text-amber-400"
                            : "text-emerald-400"
                        }`}
                      >
                        {String(countdown.mins).padStart(2, "0")}:{String(countdown.secs).padStart(2, "0")}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {countdown.expired
                          ? "Generate a new invoice to restart"
                          : `${timerMinutes} minute window · Buyer must pay before timer runs out`}
                      </p>
                    </div>

                    {/* Refresh Button */}
                    {countdown.expired && (
                      <button
                        onClick={() => countdown.reset(timerMinutes * 60)}
                        className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-[12px] font-bold text-white hover:bg-violet-500 shadow-lg transition-all flex-shrink-0"
                      >
                        <RefreshCw size={14} />
                        Restart
                      </button>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="h-2 w-full rounded-full bg-[#1a1a24] overflow-hidden mt-4">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ${
                        countdown.expired
                          ? "bg-red-500"
                          : countdown.timeLeft < 120
                          ? "bg-red-500"
                          : countdown.timeLeft < 300
                          ? "bg-amber-500"
                          : "bg-gradient-to-r from-emerald-500 to-teal-500"
                      }`}
                      style={{ width: `${countdown.pct}%` }}
                    />
                  </div>
                </div>

                {/* QR Code + Amount */}
                <div className="flex flex-col items-center py-4 space-y-4">
                  <QRCodeDisplay value={selectedCoin.address} size={200} coinSymbol={selectedCoin.symbol} />

                  <div className="text-center space-y-1">
                    <p className="text-[12px] text-zinc-400 font-medium">
                      Send exactly
                    </p>
                    <p className="text-[28px] font-black text-white tracking-tight">
                      ${amount}
                      <span className="text-[14px] text-zinc-400 font-bold ml-2">
                        in {selectedCoin.symbol}
                      </span>
                    </p>
                    <p className="text-[11.5px] text-zinc-500">
                      via <span className="text-zinc-300 font-semibold">{selectedCoin.network}</span> network
                    </p>
                  </div>
                </div>

                {/* Wallet Address */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                    Send to this {selectedCoin.symbol} address
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 rounded-xl border border-[#272730] bg-[#0c0c10] px-3.5 py-3 text-[12px] font-mono text-zinc-300 break-all select-all">
                      {selectedCoin.address}
                    </div>
                    <button
                      onClick={copyAddress}
                      className="flex-shrink-0 flex items-center justify-center w-11 h-11 rounded-xl border border-[#272730] bg-[#181820] text-zinc-400 hover:text-white hover:border-violet-500/40 transition-all"
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                </div>

                {/* Status Indicators */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-[#1e1e28] bg-[#0c0c10] p-3 text-center">
                    <p className="text-[10.5px] text-zinc-500 font-bold">Network</p>
                    <p className="text-[12.5px] font-bold text-white mt-0.5">{selectedCoin.network}</p>
                  </div>
                  <div className="rounded-xl border border-[#1e1e28] bg-[#0c0c10] p-3 text-center">
                    <p className="text-[10.5px] text-zinc-500 font-bold">Confirmations</p>
                    <p className="text-[12.5px] font-bold text-white mt-0.5">{selectedCoin.confirmations} required</p>
                  </div>
                  <div className="rounded-xl border border-[#1e1e28] bg-[#0c0c10] p-3 text-center">
                    <p className="text-[10.5px] text-zinc-500 font-bold">Status</p>
                    <p className="text-[12.5px] font-bold text-amber-400 mt-0.5 flex items-center justify-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Waiting
                    </p>
                  </div>
                </div>

                {/* Warning */}
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/[0.06] border border-amber-500/15">
                  <AlertTriangle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
                  <p className="text-[11.5px] text-zinc-300 leading-relaxed">
                    Send <span className="font-bold text-white">only {selectedCoin.symbol}</span> on the <span className="font-bold text-white">{selectedCoin.network}</span> network to this address. Sending any other token or using a different network will result in permanent loss.
                  </p>
                </div>
              </div>
            ) : (
              /* Empty State */
              <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-10 flex flex-col items-center justify-center text-center space-y-4 min-h-[500px]">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-violet-600/20 to-indigo-600/20 border border-violet-500/20 flex items-center justify-center">
                  <QrCode size={36} className="text-violet-400" />
                </div>
                <h3 className="text-[18px] font-bold text-white">Generate a Payment Invoice</h3>
                <p className="text-[13px] text-zinc-400 max-w-xs">
                  Select a cryptocurrency, enter the amount, and generate a payment invoice with a QR code and real-time tracking.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════ TAB 2: TRANSACTION HISTORY ═══════ */}
      {activeTab === "transactions" && (
        <div className="space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {[
              { label: "Total Received", value: "$12,480", color: "text-emerald-400" },
              { label: "Pending", value: "3", color: "text-amber-400" },
              { label: "Completed Today", value: "18", color: "text-violet-400" },
              { label: "Success Rate", value: "94.2%", color: "text-cyan-400" },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-4">
                <p className="text-[10.5px] font-bold text-zinc-500 uppercase tracking-wider">{kpi.label}</p>
                <p className={`text-2xl font-black mt-1 ${kpi.color}`}>{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search by user, ID, or coin..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-[#222230] bg-[#141419] pl-9 pr-4 py-2.5 text-[13px] text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#222230] bg-[#141419] px-3 py-2.5 text-[13px] text-white font-medium focus:outline-none cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirming">Confirming</option>
              <option value="completed">Completed</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          {/* Transaction Table */}
          <div className="overflow-x-auto rounded-2xl border border-[#1e1e28] bg-[#111116] shadow-xl">
            <table className="w-full text-left text-[12.5px] border-collapse">
              <thead>
                <tr className="border-b border-[#1a1a24] bg-[#0d0d12] text-zinc-400 font-semibold text-[10.5px] uppercase tracking-wider">
                  <th className="p-4">Invoice</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Coin</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Confirmations</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Time</th>
                  <th className="p-4 text-right">TX Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a24]">
                {filteredTx.map((tx) => {
                  const sc = statusColors[tx.status];
                  return (
                    <tr key={tx.id} className="hover:bg-[#14141c] transition-colors">
                      <td className="p-4 font-mono font-bold text-white">{tx.id}</td>
                      <td className="p-4">
                        <p className="font-semibold text-white">{tx.user}</p>
                        <p className="text-[10.5px] text-zinc-500">{tx.plan}</p>
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-white">{tx.coin}</span>
                        <span className="text-zinc-500 ml-1 text-[11px]">{tx.network}</span>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-white">${tx.usdValue.toFixed(2)}</p>
                        <p className="text-[10.5px] text-zinc-500">{tx.amount} {tx.coin}</p>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-[#1e1e28] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                tx.status === "completed" ? "bg-emerald-500" : tx.status === "confirming" ? "bg-blue-500" : "bg-zinc-600"
                              }`}
                              style={{ width: `${(tx.confirmations / tx.requiredConfirmations) * 100}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-zinc-400 font-mono">
                            {tx.confirmations}/{tx.requiredConfirmations}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold capitalize ${sc.bg} ${sc.text}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${sc.dot}`} />
                          {tx.status}
                        </span>
                      </td>
                      <td className="p-4 text-zinc-400">{tx.createdAt}</td>
                      <td className="p-4 text-right">
                        <span className="font-mono text-[11px] text-zinc-400 hover:text-violet-400 cursor-pointer transition-colors">
                          {tx.txHash}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════ TAB 3: WALLET CONFIG ═══════ */}
      {activeTab === "wallets" && (
        <div className="space-y-5 max-w-5xl">
          <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#1a1a24] pb-4">
              <h3 className="text-[15px] font-bold text-white flex items-center gap-2">
                <Settings size={16} className="text-violet-400" />
                Receiving Wallet Addresses
              </h3>
              <button className="flex items-center gap-1.5 rounded-lg bg-violet-600/20 border border-violet-500/30 px-3 py-1.5 text-[11.5px] font-bold text-violet-300 hover:bg-violet-600/30 transition-all">
                <Plus size={13} />
                Add Coin
              </button>
            </div>

            <div className="space-y-3">
              {COINS.map((coin) => (
                <div
                  key={coin.id}
                  className="flex items-center gap-4 p-4 rounded-xl border border-[#1a1a24] bg-[#0c0c10] hover:border-[#272730] transition-colors"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-[16px] font-black flex-shrink-0"
                    style={{ backgroundColor: coin.color + "18", color: coin.color }}
                  >
                    {coin.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-bold text-white">{coin.symbol}</span>
                      <span className="text-[11px] text-zinc-500 font-medium">{coin.network}</span>
                      <span className="text-[9.5px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                        ACTIVE
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">{coin.address}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => { navigator.clipboard.writeText(coin.address); triggerToast(`${coin.symbol} address copied!`); }}
                      className="p-2 rounded-lg border border-[#272730] bg-[#181820] text-zinc-400 hover:text-white transition-all"
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
