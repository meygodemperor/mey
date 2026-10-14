"use client";

import type { MeyFieldError } from "./components/MeyField";

/**
 * @meygod/ui/forms — TanStack Form integration helpers.
 *
 * Mey ships **no** form-state library of its own; `@tanstack/react-form` is an
 * optional peer. These helpers map a form field's state onto `MeyField`'s
 * `error` prop so validation (Standard Schema or otherwise) renders in the
 * standard error slot.
 *
 * ```tsx
 * const form = useForm({ defaultValues: { name: "" }, onSubmit: … });
 * <form.Field name="name">
 *   {(field) => (
 *     <MeyField label="Name" error={meyFieldError(field)} required>
 *       <MeyInput value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} />
 *     </MeyField>
 *   )}
 * </form.Field>
 * ```
 */

/** Minimal structural shape of a TanStack form field (avoids tight coupling). */
export interface MeyTanstackField {
  state: {
    meta: {
      errors: unknown[];
      isTouched?: boolean;
      isValid?: boolean;
    };
  };
}

/** Extract a `MeyFieldError` from a TanStack form field's validation state. */
export function meyFieldError(field: MeyTanstackField): MeyFieldError {
  const errors = field.state.meta.errors;
  if (!errors || errors.length === 0) return undefined;
  const messages = errors
    .map((e) => {
      if (e == null) return "";
      if (typeof e === "string") return e;
      if (e instanceof Error) return e.message;
      if (typeof e === "object" && "message" in e) return String((e as { message?: unknown }).message ?? "");
      return String(e);
    })
    .filter(Boolean);
  return messages.length ? messages : undefined;
}
