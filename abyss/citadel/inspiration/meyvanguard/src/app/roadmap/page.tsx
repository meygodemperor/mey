"use client";

import { useEffect } from "react";
import { MeyInspiration } from "@meygod/core";
import { MEYVANGUARD_CONFIG } from "@meyvanguard/core";
import MeyVanguardNav from "@/components/MeyVanguardNav";
import MeyVanguardFooter from "@/components/MeyVanguardFooter";
import {
  Gate,
  NorthStar,
  Parliament,
  Plan,
  RoadmapHero,
  Slate,
  Target,
  Watch,
  Workstreams,
} from "@/components/roadmap";

export default function RoadmapPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = "The Roadmap — MeyVanguard";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <MeyInspiration
      config={MEYVANGUARD_CONFIG}
      nav={({ motion, brand }) => <MeyVanguardNav motion={motion} brand={brand} />}
      customizeHref="/customize"
      floatingCustomize={false}
      footer={() => <MeyVanguardFooter />}
    >
      <RoadmapHero />
      <NorthStar />
      <Parliament />
      <Gate />
      <Target />
      <Slate />
      <Plan />
      <Workstreams />
      <Watch />
    </MeyInspiration>
  );
}
