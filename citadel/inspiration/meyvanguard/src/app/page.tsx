"use client";

import { MeyInspiration } from "@meygod/core";
import { MEYVANGUARD_CONFIG } from "@meyvanguard/core";
import MeyVanguardNav from "@/components/MeyVanguardNav";
import MeyVanguardFooter from "@/components/MeyVanguardFooter";
import {
  Academy,
  Agency,
  Alliance,
  Call,
  Council,
  Hero,
  Sword,
} from "@/components/sections";

export default function MeyVanguardInspiration() {
  return (
    <MeyInspiration
      config={MEYVANGUARD_CONFIG}
      nav={({ motion, brand }) => <MeyVanguardNav motion={motion} brand={brand} />}
      customizeHref="/customize"
      floatingCustomize={false}
      footer={() => <MeyVanguardFooter />}
    >
      <Hero />
      <Sword />
      <Agency />
      <Council />
      <Alliance />
      <Call />
      <Academy />
    </MeyInspiration>
  );
}
