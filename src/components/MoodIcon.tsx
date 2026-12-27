import {
  CloudRain,
  Coffee,
  Ghost,
  Heart,
  Laugh,
  Sunrise,
  Telescope,
  Zap,
  type LucideIcon,
} from "lucide-react";

import type { MoodIcon as MoodIconName } from "@/lib/moods";

const ICONS: Record<MoodIconName, LucideIcon> = {
  coffee: Coffee,
  zap: Zap,
  "cloud-rain": CloudRain,
  telescope: Telescope,
  laugh: Laugh,
  ghost: Ghost,
  sunrise: Sunrise,
  heart: Heart,
};

export function MoodIcon({ name, className }: { name: MoodIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden="true" />;
}
