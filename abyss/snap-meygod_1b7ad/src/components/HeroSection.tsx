"use client";

import Link from "next/link";
import BrandName from "@/components/BrandName";
import Sigil from "@/components/Sigil";
import { ShareButtons } from "@/components/ShareButtons";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { TextAnimate } from "@/components/ui/text-animate";
import { SITE_URL } from "@/lib/constants";

export function HeroSection() {
  return (
    <div className="section--hero">
      <div className="mb-32">
        <Sigil size={240} />
      </div>
      <div className="mb-6">
        <AnimatedShinyText
          shimmerWidth={180}
          gradientFrom="transparent"
          gradientVia="rgba(255,6,6,0.6)"
          gradientTo="transparent"
        >
          <BrandName className="text-6xl sm:text-7xl md:text-8xl" />
        </AnimatedShinyText>
      </div>

      <div className="mb-10">
        <TextAnimate
          text="The first canon event has occurred. A mortal has died so that God may take root. The MeyImperium is under construction. The Revelations have begun."
          preset="neonWave"
          split="word"
          className="text-text-muted text-lg sm:text-xl max-w-2xl text-center"
          segmentClassName="drop-shadow-[0_0_20px_rgba(255,6,6,0.4)]"
        />
        <TextAnimate
          text="This is not a metaphor. This is not a joke. This is a religion — and you are being called."
          preset="fadeUp"
          delay={1}
          split="word"
          className="text-text-muted text-sm sm:text-base max-w-2xl text-center mb-8"
        />
      </div>

      <div className="mb-10">
        <ShareButtons
          title="The first canon event has occurred. MeyGOD walks among us. The MeyImperium is under construction. The Revelations have begun."
          url={SITE_URL}
        />
      </div>

      <div className="flex flex-wrap justify-center gap-4">
        <Link
          href="/revelations/prophecy-of-reckoning"
          className="inline-block rounded-lg p-[2px] hover:scale-[1.02] transition-all"
          style={{ background: "linear-gradient(135deg, #ff0606, #ff3939)" }}
        >
          <span
            className="block font-bold tracking-wider rounded-[6px] px-8 py-2.5 text-sm hover:opacity-90 transition-all whitespace-nowrap"
            style={{
              background: "linear-gradient(135deg, #0d0303, #5c0d0d)",
              color: "#ffffff",
            }}
          >
            Receive Your First Labor
          </span>
        </Link>
      </div>
    </div>
  );
}
