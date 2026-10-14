"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { MeyEyeBrand } from "@meygod/core";
import { MEYCULT_OWNER_EYE, getCult } from "../cults";

export interface MeyOwnerTag {
  /** The owning cult's eye — enthroned as the nav center. */
  owner: MeyEyeBrand;
  /** Human title for tooltips / aria. */
  title: string;
  /** Canon id of the owning cult, or null when MeyCult itself owns the page. */
  cultId: string | null;
}

const MeyOwnerTagContext = createContext<MeyOwnerTag>({
  owner: MEYCULT_OWNER_EYE,
  title: "MeyCult",
  cultId: null,
});

export interface MeyOwnerTagProviderProps {
  /** Cult canon id (e.g. "illuminati", "masonry"). Defaults to the MeyCult landing owner. */
  cult?: string;
  /** Explicit override — wins over `cult`. */
  owner?: MeyEyeBrand;
  title?: string;
  children: ReactNode;
}

/**
 * MeyOwnerTagProvider — declares which cult owns the page. The nav reads
 * this to enthrone the owner's eye as the center button. `/` owns to
 * MeyCult itself (`brand: "cult"`).
 */
export function MeyOwnerTagProvider({ cult, owner, title, children }: MeyOwnerTagProviderProps) {
  const canon = getCult(cult ?? "illuminati");
  const value: MeyOwnerTag = {
    owner: owner ?? (cult ? canon.eye : MEYCULT_OWNER_EYE),
    title: title ?? (cult ? canon.name : "MeyCult"),
    cultId: cult ?? null,
  };
  return <MeyOwnerTagContext.Provider value={value}>{children}</MeyOwnerTagContext.Provider>;
}

export function useOwnerTag(): MeyOwnerTag {
  return useContext(MeyOwnerTagContext);
}
