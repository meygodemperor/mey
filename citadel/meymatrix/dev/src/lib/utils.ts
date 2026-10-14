import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** shadcn class joiner — site chrome only, not part of the Mey library. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
