import { Building2, ClipboardList, GraduationCap, LayoutGrid, Users, Video } from "lucide-react";
import type { ServiceLink } from "@/content/site";

const map = {
  video: Video,
  graduation: GraduationCap,
  layout: LayoutGrid,
  users: Users,
  clipboard: ClipboardList,
  building: Building2,
} as const;

export function ServiceIcon({ name, className }: { name: ServiceLink["icon"]; className?: string }) {
  const Icon = map[name];
  return <Icon className={className} aria-hidden="true" />;
}
