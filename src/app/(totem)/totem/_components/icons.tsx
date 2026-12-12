import {
  BookOpen,
  CalendarClock,
  CalendarHeart,
  Church,
  CirclePlay,
  Droplets,
  Globe,
  Hand,
  HandHeart,
  HeartHandshake,
  House,
  Mail,
  MessageCircle,
  Phone,
  QrCode,
  Share2,
  Sparkles,
  Users,
  Video,
  AtSign,
  type LucideIcon,
} from "lucide-react";

/** Ícones disponíveis para os módulos (chave gravada em tenant_modules.icon). */
const MODULE_ICONS: Record<string, LucideIcon> = {
  church: Church,
  users: Users,
  "calendar-clock": CalendarClock,
  "calendar-heart": CalendarHeart,
  home: House,
  "hand-heart": HandHeart,
  "hand-wave": Hand,
  droplets: Droplets,
  "book-open": BookOpen,
  "heart-handshake": HeartHandshake,
  "qr-code": QrCode,
  "play-circle": CirclePlay,
  "message-circle": MessageCircle,
  share: Share2,
};

export function ModuleIcon({ name, className }: { name: string | null; className?: string }) {
  const Icon = (name && MODULE_ICONS[name]) || Sparkles;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.8} />;
}

const LINK_ICONS: Record<string, LucideIcon> = {
  instagram: AtSign,
  youtube: Video,
  facebook: Globe,
  tiktok: Video,
  whatsapp: MessageCircle,
  site: Globe,
  phone: Phone,
  email: Mail,
};

export function LinkIcon({ kind, className }: { kind: string; className?: string }) {
  const Icon = LINK_ICONS[kind] ?? Globe;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.8} />;
}
