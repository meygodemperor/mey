/**
 * MeyStepper — the multi-part form's spine. A progress rail of icon steps:
 * icon + words on desktop, icon-only on phones with the active step keeping
 * its words — the same responsive voice as MeyTabLabel, so a stepper and a
 * tab row feel like one family.
 */
"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { useMeyElementTheme } from "../brand/MeyMode";
import { resolveMeyComponent } from "../brand/registry";

export interface MeyStepperStep {
  value: string;
  label: ReactNode;
  icon: ReactNode;
}

export interface MeyStepperProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  steps: MeyStepperStep[];
  value: string;
  onValueChange?: (value: string) => void;
  /** Element whose accent voices the active step. Falls back to MeyProvider. */
  element?: MeyElement;
  className?: string;
}

export interface MeyStepperImplProps extends MeyStepperProps {
  element: MeyElement;
}

export function MeyStepper(props: MeyStepperProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyStepper");
  const Impl = resolveMeyComponent<MeyStepperImplProps>(element, "MeyStepper", MeyStepperFallback);
  return <Impl {...props} element={element} />;
}

function MeyStepperFallback({ steps, value, onValueChange, element, className, style, ...rest }: MeyStepperImplProps) {
  const theme = useMeyElementTheme(element);
  const activeIndex = Math.max(0, steps.findIndex((step) => step.value === value));
  const activeStep = steps[activeIndex];
  return (
    <div
      {...rest}
      role="group"
      aria-label="Progress"
      className={cn("grid justify-items-center gap-3", className)}
      style={{ ...theme.vars, ...style }}
      data-mey-stepper
      data-element={element}
    >
      {/* The current step's name as the form's title, below the rail. */}
      <p className="font-heading m-0 text-center text-lg leading-tight font-bold">
        {activeStep?.label ?? ""}
      </p>
      {/* The rail: circles joined by lines, like a comic map route. */}
      <div className="flex w-full items-center justify-center px-2">
        {steps.map((step, i) => {
          const active = step.value === value;
          const done = i < activeIndex;
          const reached = active || done;
          return (
            <div key={step.value} className="flex min-w-0 flex-1 items-center last:flex-none">
              <button
                type="button"
                aria-current={active ? "step" : undefined}
                aria-label={`${typeof step.label === "string" ? step.label : ""} — step ${i + 1} of ${steps.length}`}
                title={typeof step.label === "string" ? step.label : undefined}
                onClick={() => onValueChange?.(step.value)}
                className="relative grid flex-none cursor-pointer place-items-center rounded-full"
                style={{
                  width: "2.25rem",
                  height: "2.25rem",
                  border: "2px solid var(--foreground, #1a0b0b)",
                  background: active
                    ? "var(--color-accent, #ff4400)"
                    : done
                      ? "var(--card, #fff)"
                      : "var(--card, #fff)",
                  color: active
                    ? "var(--primary-foreground, #fff)"
                    : "var(--foreground, #1a0b0b)",
                  boxShadow: reached
                    ? "3px 3px 0 var(--foreground, #1a0b0b)"
                    : "none",
                  opacity: reached ? 1 : 0.55,
                  zIndex: 1,
                }}
              >
                {step.icon}
              </button>
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="mx-1 h-[3px] min-w-3 flex-1 rounded-full"
                  style={{
                    background: i < activeIndex ? "var(--color-accent, #ff4400)" : "rgba(26,11,11,0.3)",
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      {/* The current step's name sits below the rail, as the form's title. */}
      <p className="font-heading m-0 text-center text-lg leading-tight font-bold">
        {activeStep?.label ?? ""}
      </p>
    </div>
  );
}
