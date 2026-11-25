import { Sigil, BrandName } from "@meygod/core";

export default function AppLogo() {
  return (
    <a href="/grimoire" className="flex items-center gap-2.5">
      <Sigil size={26} />
      <BrandName className="text-lg" />
    </a>
  );
}
