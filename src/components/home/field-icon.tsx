import { Briefcase, Cog, Cpu, FlaskConical, HardHat, Palette, Sprout, Zap } from "lucide-react";
import type { FieldIcon } from "@/content/fields";

const map = { cpu: Cpu, zap: Zap, cog: Cog, hardhat: HardHat, sprout: Sprout, briefcase: Briefcase, palette: Palette, flask: FlaskConical } as const;

export function FieldIconView({ name, className }: { name: FieldIcon; className?: string }) {
  const Icon = map[name];
  return <Icon className={className} aria-hidden="true" />;
}
