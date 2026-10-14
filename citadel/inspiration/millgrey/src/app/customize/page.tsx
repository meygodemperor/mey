"use client";

import MillgreyMark from "@/components/MillgreyMark";
import { MeyCustomize, MeyInspiration } from "@meygod/core";
import { MILLGREY_CONFIG } from "@/lib/millgrey-config";
import MillgreyNav from "@/components/MillgreyNav";
import MillgreyBackground from "@/components/MillgreyBackground";

export default function CustomizePage() {
  return (
    <MeyInspiration
      config={MILLGREY_CONFIG}
      background={<MillgreyBackground />}
      nav={({ brand }) => <MillgreyNav brand={brand} />}
      showCustomizeTab={false}
      floatingCustomize={false}
      customizeHref="/customize"
    >
      <MeyCustomize
        title="Customize MillGrey"
        backHref="/"
        preview={
          <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-line p-5 text-text">
            <div className="w-[120px]">
              <MillgreyMark fluid />
            </div>
            <p className="font-heading text-xl font-semibold uppercase tracking-[0.18em]">
              MillGrey Woodworks
            </p>
          </div>
        }
      />
    </MeyInspiration>
  );
}
