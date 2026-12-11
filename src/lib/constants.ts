import {
  LayoutDashboard,
  PenLine,
  ScanSearch,
  Sparkles,
  ShieldCheck,
  User,
  CreditCard,
  CircleHelp,
  LifeBuoy,
  MessageCircle,
} from "lucide-react";

export const NAV_WORKSPACE = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { id: "humanizer", label: "Humanizer", icon: PenLine, href: "/dashboard/humanizer", active: true },
  { id: "ai-detector", label: "AI Detector", icon: ScanSearch, href: "/dashboard/ai-detector" },
  { id: "ai-writer", label: "AI Writer", icon: Sparkles, href: "/dashboard/ai-writer" },
];

export const NAV_ACCOUNT = [
  { id: "account", label: "Account", icon: User, href: "/dashboard/account" },
  { id: "plans", label: "Plans & billing", icon: CreditCard, href: "/dashboard/billing" },
];

export const NAV_HELP = [
  { id: "faq", label: "FAQ", icon: CircleHelp, href: "/dashboard/faq" },
  { id: "support", label: "Support", icon: LifeBuoy, href: "#" },
  { id: "discord", label: "Discord", icon: MessageCircle, href: "#" },
];

export const AI_WRITER_TONES = [
  "Professional",
  "Casual",
  "Academic",
  "Engaging",
  "Persuasive",
  "Informative",
];

export const AI_WRITER_LENGTHS = [
  { id: "short", label: "Short (~200 words)" },
  { id: "medium", label: "Medium (~500 words)" },
  { id: "long", label: "Long (~1000 words)" },
];

export const AI_WRITER_PRESETS = [
  "Blog Post",
  "Essay",
  "Email",
  "Product Description",
  "Social Media",
  "Article",
];
