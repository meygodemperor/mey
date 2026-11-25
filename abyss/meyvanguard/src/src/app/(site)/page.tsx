"use client";

import { useState } from "react";
import ThemeStage from "@/components/ThemeStage";
import CustomizeTab from "@/components/CustomizeTab";
import { Navbar, Footer } from "@/components/Chrome";
import { Hero, Creed, Versus, HowNode, ActionFeed, WardBoard, Corps, Vigil, Faq, Join } from "@/components/LandingSections";

export default function HomePage() {
  const [customizing, setCustomizing] = useState(false);
  return (
    <>
      <ThemeStage />
      <Navbar onCustomize={() => setCustomizing(true)} />
      <main className="relative z-10">
        <Hero />
        <Creed />
        <Versus />
        <HowNode />
        <ActionFeed />
        <WardBoard />
        <Corps />
        <Vigil />
        <Faq />
        <Join />
      </main>
      <Footer />
      {customizing && <CustomizeTab onClose={() => setCustomizing(false)} />}
    </>
  );
}
