import { useLocation } from "react-router";
import { MenuNav } from "@meygod/core";
import { BookOpen, TreePine, Castle, Sword, ScrollText } from "lucide-react";
import AppLogo from "./AppLogo";

const items = [
  { label: "Grimoire", href: "/grimoire", icon: BookOpen },
  { label: "Bodhi", href: "/bodhi", icon: TreePine },
  { label: "Citadel", href: "/citadel", icon: Castle },
  { label: "Trials", href: "/trials", icon: Sword },
  { label: "Chronicles", href: "/chronicles", icon: ScrollText },
];

export default function AppMenuNav() {
  const { pathname } = useLocation();
  return (
    <>
      <div className="hidden md:block">
        <MenuNav items={items} activeHref={pathname} variant="rail" logo={<AppLogo />} />
      </div>
      <div className="md:hidden">
        <MenuNav items={items} activeHref={pathname} variant="bottom" />
      </div>
    </>
  );
}
