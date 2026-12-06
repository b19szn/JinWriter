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
  { id: "account", label: "Account", icon: User, href: "#" },
  { id: "plans", label: "Plans & Pricing", icon: CreditCard, href: "#" },
];

export const NAV_HELP = [
  { id: "faq", label: "FAQ", icon: CircleHelp, href: "#" },
  { id: "support", label: "Support", icon: LifeBuoy, href: "#" },
  { id: "discord", label: "Discord", icon: MessageCircle, href: "#" },
];

export const HUMANIZER_LEVELS = [
  { level: 1, description: "Minimal changes with basic word swaps" },
  { level: 2, description: "Light rewording with minor adjustments" },
  { level: 3, description: "Moderate paraphrasing with some restructuring" },
  { level: 4, description: "Balanced rewrite with structural changes" },
  { level: 5, description: "Significant rewording and sentence restructuring" },
  { level: 6, description: "Extensive rewrite with varied vocabulary" },
  { level: 7, description: "Heavy rewrite with diverse phrasing" },
  { level: 8, description: "Heavy rewrite with maximum variation" },
  { level: 9, description: "Near-complete transformation of text" },
  { level: 10, description: "Complete rewrite with full creative freedom" },
];

export const MODELS = [
  { id: "jin-mini", label: "Jin 5.2 Mini" },
  { id: "jin-pro", label: "Jin 5.2 Pro" },
  { id: "legacy", label: "Legacy" },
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

export const USER_PROFILE = {
  name: "Shezan mahmud",
  email: "shezanmahmud2003@gmail.com",
  plan: "Free Plan",
  avatar: "S",
};
