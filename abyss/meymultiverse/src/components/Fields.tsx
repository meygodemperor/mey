/** Kit-voiced form fields (MeyInput/MeyTextarea/MeyLabel) + a native select. */
"use client";

import { MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import type { ReactNode } from "react";

export function TextField({
  id, label, value, onChange, placeholder, type = "text", disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <div className="mm-field">
      <MeyLabel htmlFor={id}>{label}</MeyLabel>
      <MeyInput id={id} type={type} value={value} placeholder={placeholder} disabled={disabled}
        onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function AreaField({
  id, label, value, onChange, placeholder, rows = 3, disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
}) {
  return (
    <div className="mm-field">
      <MeyLabel htmlFor={id}>{label}</MeyLabel>
      <MeyTextarea id={id} value={value} placeholder={placeholder} rows={rows} disabled={disabled}
        onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function SelectField({
  id, label, value, onChange, children, disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="mm-field">
      <MeyLabel htmlFor={id}>{label}</MeyLabel>
      <select id={id} className="mm-select" value={value} disabled={disabled}
        onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  );
}

export function NumberField({
  id, label, value, onChange, disabled,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="mm-field">
      <MeyLabel htmlFor={id}>{label}</MeyLabel>
      <MeyInput id={id} type="number" min={0} value={String(value)} disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}
