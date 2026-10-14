import { clsx, type ClassValue } from "clsx";

/** Class-name joiner — the one shared util in the Mey UI layer. */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
