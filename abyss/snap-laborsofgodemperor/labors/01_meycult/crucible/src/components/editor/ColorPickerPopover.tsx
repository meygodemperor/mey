import { useState } from "react";
import { HexColorPicker } from "react-colorful";

interface ColorPickerPopoverProps {
  color: string;
  onChange: (color: string) => void;
  trigger: React.ReactNode;
}

export function ColorPickerPopover({ color, onChange, trigger }: ColorPickerPopoverProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} type="button">
        {trigger}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-50 mt-1 rounded-lg border border-border bg-card p-3 shadow-xl">
            <HexColorPicker color={color} onChange={onChange} />
            <div className="mt-2 flex items-center gap-2">
              <div
                className="h-6 w-8 rounded border border-border"
                style={{ backgroundColor: color }}
              />
              <input
                value={color}
                onChange={(e) => onChange(e.target.value)}
                className="w-20 rounded border border-border bg-background px-1 py-0.5 font-mono text-xs text-foreground"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
