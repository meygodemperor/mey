"use client";

import { createContext, useContext, type ReactNode } from "react";
import { MEYCULT_OWNER_EYE, getCult } from "./cults";

export interface MeyOwnerTag {
  /** The owning cult's element — enthroned as the nav center. */
  owner: string;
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
  /** Cult canon id. Defaults to the MeyCult landing owner. */
  cult?: string;
  /** Explicit override — wins over `cult`. */
  owner?: string;
  title?: string;
  children: ReactNode;
}

/**
 * MeyOwnerTagProvider — declares which cult owns the page. The nav reads
 * this to enthrone the owner's element as the center eye. `/` owns to
 * MeyCult itself.
 */
export function MeyOwnerTagProvider({ cult, owner, title, children }: MeyOwnerTagProviderProps) {
  const canon = getCult(cult ?? "illuminati");
  const value: MeyOwnerTag = {
    owner: owner ?? (cult ? canon.element : MEYCULT_OWNER_EYE),
    title: title ?? (cult ? canon.name : "MeyCult"),
    cultId: cult ?? null,
  };
  return <MeyOwnerTagContext.Provider value={value}>{children}</MeyOwnerTagContext.Provider>;
}

export function useMeyOwnerTag(): MeyOwnerTag {
  return useContext(MeyOwnerTagContext);
}
