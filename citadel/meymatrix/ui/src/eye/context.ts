"use client";

import { createContext, useContext } from "react";
import type { MeyElement } from "../elements";

/** The element of the enclosing MeyEye. Tag subcomponents inherit it so a
 * `<MeyEyeTag>` dropped into an eye's slot is voiced by that eye without
 * passing `element` again. */
const MeyEyeElementContext = createContext<MeyElement | undefined>(undefined);

export const MeyEyeElementProvider = MeyEyeElementContext.Provider;

/** Read the enclosing eye's element, if any. */
export function useMeyEyeElement(): MeyElement | undefined {
  return useContext(MeyEyeElementContext);
}
