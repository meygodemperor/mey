"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "../../cn";
import type { MeyElement } from "../../elements";
import { resolveMeyElement, useMeyElement } from "../../provider/MeyProvider";
import { useMeyElementTheme } from "../../brand/MeyMode";
import { MeyTabsContext, type MeyTabsProps } from "../../controls/MeyTabs";
import "./avatar-controls.css";

/** Re-exported under the avatar name so tab sets stay in one import. */
export { MeyTabsList, MeyTabsTrigger, MeyTabsContent } from "../../controls/MeyTabs";

/**
 * MeyAvatarTabs — sun's MeyTabs re-build: same state contract, published
 * through the generic context (so generic List/Trigger/Content interoperate),
 * comic chrome on the row.
 */
export function MeyAvatarTabs({
  element = "sun",
  value,
  defaultValue = "",
  onValueChange,
  className,
  style,
  cssVars,
  children,
  ...rest
}: Omit<MeyTabsProps, "element"> & { element?: MeyElement; cssVars?: CSSProperties; children?: ReactNode }) {
  const resolved = resolveMeyElement(element, useMeyElement(), "MeyTabs");
  const theme = useMeyElementTheme(resolved);
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;
  const resolvedValue = controlled ? value : internal;

  const select = (next: string) => {
    if (!controlled) setInternal(next);
    onValueChange?.(next);
  };

  return (
    <MeyTabsContext.Provider value={{ value: resolvedValue, select, baseId }}>
      <div
        {...rest}
        className={cn("mey-tabs", "mey-sun", className)}
        style={{ ...theme.vars, ...cssVars, ...style } as CSSProperties}
        data-mey-tabs
        data-element={resolved}
      >
        {children}
      </div>
    </MeyTabsContext.Provider>
  );
}
