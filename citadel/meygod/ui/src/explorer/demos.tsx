"use client";

import { useState, type ReactNode } from "react";
import { MeyButton } from "../components/MeyButton";
import { MeyCard } from "../components/MeyCard";
import { MeyTag } from "../components/MeyTag";
import { MeySkeleton, MeySkeletonText } from "../components/MeySkeleton";
import { MeyLoading } from "../components/MeyLoading";
import { MeyError } from "../components/MeyError";
import { MeyEmpty } from "../components/MeyEmpty";
import { MeyField, MeyInput } from "../components/MeyField";
import { MeyIcon, MEY_ICON_NAMES } from "../components/MeyIcon";
import { MeyBorderBeam } from "../components/MeyBorderBeam";
import { MeyModal } from "../components/overlay/MeyModal";
import { MeyDrawer } from "../components/overlay/MeyDrawer";
import { MeyMenu, MeyMenuItem } from "../components/overlay/MeyMenu";
import type { MeyTone } from "../types";

export function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

const TONES: MeyTone[] = ["primary", "secondary", "ghost", "danger", "success", "warning", "info", "neutral"];

export function ButtonRow() {
  return (
    <Row>
      {TONES.map((t) => (
        <MeyButton key={t} tone={t}>
          {t}
        </MeyButton>
      ))}
    </Row>
  );
}

export function ButtonSizes() {
  return (
    <Row>
      <MeyButton size="sm">Small</MeyButton>
      <MeyButton size="md">Medium</MeyButton>
      <MeyButton size="lg">Large</MeyButton>
    </Row>
  );
}

export function CardDemo() {
  return (
    <MeyCard interactive className="max-w-sm">
      <h3 className="font-heading uppercase tracking-wider">Surface</h3>
      <p className="mt-1 text-sm text-text-muted">Every brand re-skins this frame.</p>
    </MeyCard>
  );
}

export function TagRow() {
  return (
    <Row>
      {TONES.map((t) => (
        <MeyTag key={t} tone={t}>
          {t}
        </MeyTag>
      ))}
    </Row>
  );
}

export function SkeletonDemo() {
  return (
    <div className="max-w-sm space-y-4">
      <MeySkeletonText lines={3} />
      <Row>
        <MeySkeleton circle width={40} height={40} />
        <MeySkeleton width={120} height={40} />
      </Row>
    </div>
  );
}

export function LoadingDemo() {
  return (
    <div className="space-y-4">
      <MeyLoading label="Loading" />
      <MeyLoading block label="Fetching the sacred data" />
    </div>
  );
}

export function ErrorDemo() {
  return (
    <MeyError
      title="Could not reach the shrine"
      error={{ ok: false, code: "E_NETWORK", message: "The connection was lost." }}
      onRetry={() => {}}
    />
  );
}

export function EmptyDemo() {
  return <MeyEmpty title="No trials yet" description="Cast your first spell to begin." />;
}

export function FieldDemo() {
  return (
    <div className="max-w-sm space-y-4">
      <MeyField label="Name" description="Your display name." required>
        <MeyInput placeholder="MeyHero" />
      </MeyField>
      <MeyField label="Email" error="That email is already taken.">
        <MeyInput type="email" defaultValue="taken@mey.com" />
      </MeyField>
    </div>
  );
}

export function IconDemo() {
  return (
    <Row>
      {MEY_ICON_NAMES.map((name) => (
        <span key={name} className="inline-flex flex-col items-center gap-1 text-text-muted" title={name}>
          <MeyIcon name={name} />
          <span className="text-[10px]">{name}</span>
        </span>
      ))}
    </Row>
  );
}

export function BeamDemo() {
  return (
    <MeyBorderBeam className="w-64 p-6">
      <p className="text-sm">A pure-CSS beam.</p>
    </MeyBorderBeam>
  );
}

export function ModalDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MeyButton onClick={() => setOpen(true)}>Open modal</MeyButton>
      <MeyModal
        open={open}
        onClose={() => setOpen(false)}
        title="Confirm"
        description="Focus is trapped; Escape closes."
        footer={
          <>
            <MeyButton tone="ghost" onClick={() => setOpen(false)}>
              Cancel
            </MeyButton>
            <MeyButton tone="primary" onClick={() => setOpen(false)}>
              Confirm
            </MeyButton>
          </>
        }
      >
        <p className="text-sm text-text-muted">Modal body.</p>
      </MeyModal>
    </>
  );
}

export function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MeyButton onClick={() => setOpen(true)}>Open drawer</MeyButton>
      <MeyDrawer open={open} onClose={() => setOpen(false)} title="Panel">
        <p className="text-sm text-text-muted">Drawer content.</p>
      </MeyDrawer>
    </>
  );
}

export function MenuDemo() {
  const [picked, setPicked] = useState<string>("—");
  return (
    <Row>
      <MeyMenu trigger={<MeyButton>Actions</MeyButton>}>
        <MeyMenuItem onClick={() => setPicked("Edit")}>Edit</MeyMenuItem>
        <MeyMenuItem onClick={() => setPicked("Duplicate")}>Duplicate</MeyMenuItem>
        <MeyMenuItem onClick={() => setPicked("Delete")}>Delete</MeyMenuItem>
      </MeyMenu>
      <span className="text-sm text-text-muted">Picked: {picked}</span>
    </Row>
  );
}
