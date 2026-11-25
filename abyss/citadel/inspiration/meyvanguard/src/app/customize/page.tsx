"use client";

import { MeyCustomize, MeyInspiration } from "@meygod/core";
import { MEYVANGUARD_CONFIG } from "@meyvanguard/core";
import MeyVanguardNav from "@/components/MeyVanguardNav";
import MeyVanguardFooter from "@/components/MeyVanguardFooter";
import { MeyVanguardEye, MeyWordmark } from "@meyvanguard/core";

export default function CustomizePage() {
  return (
    <MeyInspiration
      config={MEYVANGUARD_CONFIG}
      nav={({ motion, brand }) => <MeyVanguardNav motion={motion} brand={brand} />}
      showCustomizeTab={false}
      customizeHref="/customize"
      floatingCustomize={false}
      footer={() => <MeyVanguardFooter />}
    >
      <MeyCustomize
        title="Customize MeyVanguard"
        backHref="/"
        preview={
          <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-line/60 p-5">
            <div className="w-[120px]">
              <MeyVanguardEye fluid />
            </div>
            <MeyWordmark className="text-2xl" glow="logo" />
          </div>
        }
      />
    </MeyInspiration>
  );
}
