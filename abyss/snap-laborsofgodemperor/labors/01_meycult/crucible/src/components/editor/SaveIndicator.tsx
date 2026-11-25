import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Clock, Save, AlertCircle } from "lucide-react";

interface SaveIndicatorProps {
  isDirty: boolean;
  isSaving: boolean;
  lastSaved: Date | null;
  hasError: boolean;
  onSave: () => void;
}

export function SaveIndicator({ isDirty, isSaving, lastSaved, hasError, onSave }: SaveIndicatorProps) {
  const [timeAgo, setTimeAgo] = useState("");

  useEffect(() => {
    if (!lastSaved) return;
    const tick = () => {
      const sec = Math.floor((Date.now() - lastSaved.getTime()) / 1000);
      if (sec < 10) setTimeAgo("just now");
      else if (sec < 60) setTimeAgo(`${sec}s ago`);
      else setTimeAgo(`${Math.floor(sec / 60)}m ago`);
    };
    tick();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, [lastSaved]);

  if (hasError) {
    return (
      <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs text-crucible-no" onClick={onSave}>
        <AlertCircle className="h-3 w-3" /> Failed — Retry
      </Button>
    );
  }

  if (isSaving) {
    return (
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        <span className="h-2 w-2 animate-pulse rounded-full bg-crucible-accent" />
        Saving…
      </span>
    );
  }

  if (isDirty) {
    return (
      <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs text-muted-foreground" onClick={onSave}>
        <Save className="h-3 w-3" /> Save
      </Button>
    );
  }

  if (lastSaved) {
    return (
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        <Clock className="h-3 w-3" /> Saved {timeAgo}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1 text-xs text-muted-foreground">
      <Clock className="h-3 w-3" /> No changes
    </span>
  );
}
