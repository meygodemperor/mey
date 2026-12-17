"use client";

/**
 * MeyParadise seat forms — every mutation goes through a route
 * handler. Readings and task ticks are offline-first (outbox write
 * in lib/offline, then the network attempt); the rest post directly
 * and refresh the server components.
 */
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeySelect, MeySwitch } from "@meymatrix/ui";
import type { CitadelView, DeviceView, RoutineView, TaskView } from "@/lib/board-types";
import { enqueueReading, enqueueTaskToggle, newOpId } from "@/lib/offline";

async function postJson(path: string, body: Record<string, unknown>): Promise<{ ok: boolean; text: string; data?: Record<string, unknown> }> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok, text: res.ok ? "" : String(data.error ?? "Request failed."), data };
  } catch {
    return { ok: false, text: "Could not reach the server — the entry is queued where the seat supports offline." };
  }
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <MeyLabel htmlFor={htmlFor}>{label}</MeyLabel>
      {children}
    </div>
  );
}

function FormMsg({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <p role="status" className="text-sm" style={{ color: "var(--mey-accent2)" }}>
      {msg}
    </p>
  );
}

/** Log a user-entered reading for a device. Offline-first via the outbox. */
export function ReadingForm({ devices }: { devices: DeviceView[] }) {
  const router = useRouter();
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? "");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const sensorDevices = devices;
  if (sensorDevices.length === 0) return null;
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const v = Number(value);
        if (!deviceId || !Number.isFinite(v)) {
          setMsg("Pick a device and enter a number.");
          return;
        }
        const sent = await enqueueReading({
          id: newOpId(),
          updated_at: new Date().toISOString(),
          device_id: deviceId,
          value: v,
          note: note.trim(),
        });
        setMsg(
          sent
            ? "Reading logged (user-logged). Routines watching this device were evaluated."
            : "Reading saved on this device — it will sync when you are back online.",
        );
        setValue("");
        setNote("");
        router.refresh();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Device" htmlFor="reading-device">
          <MeySelect id="reading-device" value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
            {sensorDevices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.roomName})
              </option>
            ))}
          </MeySelect>
        </Field>
        <Field label="Reading (your logged value)" htmlFor="reading-value">
          <MeyInput id="reading-value" type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. 14.2" required />
        </Field>
        <Field label="Note" htmlFor="reading-note">
          <MeyInput id="reading-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="How you took it" />
        </Field>
      </div>
      <FormMsg msg={msg} />
      <MeyButton type="submit" size="sm" className="w-fit">
        Log reading
      </MeyButton>
      <p className="text-xs opacity-70">
        Logged readings are checked against the routine rules below. Nothing is sensed automatically — the value is what you enter.
      </p>
    </form>
  );
}

/** Set the owner-logged state of a device (on/off/locked/armed…). */
export function DeviceStateForm({ device }: { device: DeviceView }) {
  const router = useRouter();
  const [state, setState] = useState(device.state);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const res = await fetch("/api/devices", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ deviceId: device.id, state: state.trim(), note: note.trim() }),
        });
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        setMsg(res.ok ? "State recorded." : String(data.error ?? "Could not record the state."));
        if (res.ok) router.refresh();
      }}
    >
      <Field label="Recorded state" htmlFor={`state-${device.id}`}>
        <MeyInput id={`state-${device.id}`} value={state} onChange={(e) => setState(e.target.value)} />
      </Field>
      <Field label="Note" htmlFor={`statenote-${device.id}`}>
        <MeyInput id={`statenote-${device.id}`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
      </Field>
      <MeyButton type="submit" variant="outline" size="sm">
        Record state
      </MeyButton>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Register a new device in the home registry. */
export function DeviceForm({ rooms }: { rooms: { id: string; name: string }[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/devices", {
          name: String(fd.get("name") ?? ""),
          kind: String(fd.get("kind") ?? "other"),
          roomId: String(fd.get("roomId") ?? ""),
          unit: String(fd.get("unit") ?? ""),
          state: String(fd.get("state") ?? ""),
        });
        setMsg(res.ok ? "Device registered." : res.text);
        if (res.ok) {
          form.reset();
          router.refresh();
        }
      }}
    >
      <Field label="Device name" htmlFor="device-name">
        <MeyInput id="device-name" name="name" required placeholder="e.g. Porch Light" />
      </Field>
      <Field label="Kind" htmlFor="device-kind">
        <MeySelect id="device-kind" name="kind" defaultValue="other">
          {["sensor", "light", "lock", "climate", "power", "security", "other"].map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </MeySelect>
      </Field>
      <Field label="Room" htmlFor="device-room">
        <MeySelect id="device-room" name="roomId" defaultValue="">
          <option value="">Unassigned</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </MeySelect>
      </Field>
      <Field label="Unit you log in (optional)" htmlFor="device-unit">
        <MeyInput id="device-unit" name="unit" placeholder="°C, %RH, kWh…" />
      </Field>
      <Field label="State right now (as you record it)" htmlFor="device-state">
        <MeyInput id="device-state" name="state" placeholder="off / on / locked…" />
      </Field>
      <div className="flex items-end">
        <MeyButton type="submit" size="sm">Register device</MeyButton>
      </div>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Add a room to the home's floor-plan grid. */
export function RoomForm() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/rooms", {
          name: String(fd.get("name") ?? ""),
          kind: String(fd.get("kind") ?? ""),
          level: String(fd.get("level") ?? "ground"),
          gridX: String(fd.get("gridX") ?? "0"),
          gridY: String(fd.get("gridY") ?? "0"),
        });
        setMsg(res.ok ? "Room added to the plan." : res.text);
        if (res.ok) {
          form.reset();
          router.refresh();
        }
      }}
    >
      <Field label="Room name" htmlFor="room-name">
        <MeyInput id="room-name" name="name" required placeholder="e.g. Library" />
      </Field>
      <Field label="Kind" htmlFor="room-kind">
        <MeyInput id="room-kind" name="kind" placeholder="e.g. reading room" />
      </Field>
      <Field label="Level" htmlFor="room-level">
        <MeySelect id="room-level" name="level" defaultValue="ground">
          {["ground", "upper", "lower", "outdoor"].map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </MeySelect>
      </Field>
      <Field label="Grid column" htmlFor="room-gx">
        <MeyInput id="room-gx" name="gridX" type="number" defaultValue="0" />
      </Field>
      <Field label="Grid row" htmlFor="room-gy">
        <MeyInput id="room-gy" name="gridY" type="number" defaultValue="0" />
      </Field>
      <div className="flex items-end">
        <MeyButton type="submit" size="sm">Add room</MeyButton>
      </div>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Write a new deterministic routine rule. */
export function RoutineForm({ devices }: { devices: DeviceView[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  if (devices.length === 0) return <p className="text-sm opacity-70">Register a device first — routines watch logged readings.</p>;
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/routines", {
          name: String(fd.get("name") ?? ""),
          description: String(fd.get("description") ?? ""),
          triggerDeviceId: String(fd.get("triggerDeviceId") ?? ""),
          operator: String(fd.get("operator") ?? ">"),
          threshold: String(fd.get("threshold") ?? ""),
          actionText: String(fd.get("actionText") ?? ""),
        });
        setMsg(res.ok ? "Routine added to the visible rule list." : res.text);
        if (res.ok) {
          form.reset();
          router.refresh();
        }
      }}
    >
      <Field label="Routine name" htmlFor="routine-name">
        <MeyInput id="routine-name" name="name" required placeholder="e.g. Cold snap" />
      </Field>
      <Field label="When this device's logged reading…" htmlFor="routine-device">
        <MeySelect id="routine-device" name="triggerDeviceId" defaultValue={devices[0]?.id}>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>{d.name} ({d.unit || "no unit"})</option>
          ))}
        </MeySelect>
      </Field>
      <Field label="Operator" htmlFor="routine-op">
        <MeySelect id="routine-op" name="operator" defaultValue="<">
          {[">", ">=", "<", "<=", "="].map((op) => (
            <option key={op} value={op}>{op}</option>
          ))}
        </MeySelect>
      </Field>
      <Field label="Threshold" htmlFor="routine-threshold">
        <MeyInput id="routine-threshold" name="threshold" type="number" step="any" required placeholder="e.g. 16" />
      </Field>
      <Field label="…create this action task" htmlFor="routine-action">
        <MeyInput id="routine-action" name="actionText" required placeholder="e.g. Light the stove" />
      </Field>
      <Field label="Description (optional)" htmlFor="routine-desc">
        <MeyInput id="routine-desc" name="description" placeholder="Why this rule exists" />
      </Field>
      <div className="flex items-end">
        <MeyButton type="submit" size="sm">Add routine</MeyButton>
      </div>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Enable/disable a routine rule. */
export function RoutineToggle({ routine }: { routine: RoutineView }) {
  const router = useRouter();
  const [on, setOn] = useState(routine.enabled);
  return (
    <MeySwitch
      aria-label={`${routine.name} enabled`}
      checked={on}
      onCheckedChange={async (next) => {
        setOn(next);
        const res = await fetch("/api/routines", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: routine.id, enabled: next }),
        });
        if (!res.ok) setOn(!next);
        else router.refresh();
      }}
    />
  );
}

/** Tick an action task open/done (offline-first). */
export function TaskToggle({ task }: { task: TaskView }) {
  const router = useRouter();
  const [done, setDone] = useState(task.status === "done");
  const [pending, setPending] = useState(false);
  return (
    <MeySwitch
      aria-label={`Task done: ${task.title}`}
      checked={done}
      disabled={pending}
      onCheckedChange={async (next) => {
        setDone(next);
        setPending(true);
        await enqueueTaskToggle({ id: task.id, updated_at: new Date().toISOString(), done: next });
        setPending(false);
        router.refresh();
      }}
    />
  );
}

/** Add a hand-written task to the checklist. */
export function TaskForm() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/tasks", {
          title: String(fd.get("title") ?? ""),
          detail: String(fd.get("detail") ?? ""),
        });
        setMsg(res.ok ? "Task added." : res.text);
        if (res.ok) {
          form.reset();
          router.refresh();
        }
      }}
    >
      <Field label="Task" htmlFor="task-title">
        <MeyInput id="task-title" name="title" required placeholder="e.g. Close the shutters" />
      </Field>
      <Field label="Detail (optional)" htmlFor="task-detail">
        <MeyInput id="task-detail" name="detail" />
      </Field>
      <MeyButton type="submit" variant="outline" size="sm">Add task</MeyButton>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Enter today's manual meter read; the day cost derives from it. */
export function MeterForm() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/meter", {
          day: String(fd.get("day") ?? ""),
          kwh: String(fd.get("kwh") ?? ""),
          note: String(fd.get("note") ?? ""),
        });
        setMsg(res.ok ? "Meter read recorded — today's cost derives from it on the Ledger." : res.text);
        if (res.ok) {
          form.reset();
          router.refresh();
        }
      }}
    >
      <Field label="Day" htmlFor="meter-day">
        <MeyInput id="meter-day" name="day" type="date" required />
      </Field>
      <Field label="Meter read for the day (kWh used)" htmlFor="meter-kwh">
        <MeyInput id="meter-kwh" name="kwh" type="number" step="any" min="0" required placeholder="e.g. 9.4" />
      </Field>
      <Field label="Note" htmlFor="meter-note">
        <MeyInput id="meter-note" name="note" placeholder="Optional" />
      </Field>
      <MeyButton type="submit" size="sm" className="w-fit">Record meter read</MeyButton>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Enter a manual running cost for the ledger. */
export function LedgerForm() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/ledger", {
          label: String(fd.get("label") ?? ""),
          amountRand: String(fd.get("amount") ?? ""),
          kind: String(fd.get("kind") ?? "other"),
          day: String(fd.get("day") ?? ""),
          note: String(fd.get("note") ?? ""),
        });
        setMsg(res.ok ? "Cost entered in the ledger." : res.text);
        if (res.ok) {
          form.reset();
          router.refresh();
        }
      }}
    >
      <Field label="Cost label" htmlFor="ledger-label">
        <MeyInput id="ledger-label" name="label" required placeholder="e.g. Firewood bundle" />
      </Field>
      <Field label="Amount (rand)" htmlFor="ledger-amount">
        <MeyInput id="ledger-amount" name="amount" type="number" step="0.01" min="0" required placeholder="185.00" />
      </Field>
      <Field label="Kind" htmlFor="ledger-kind">
        <MeySelect id="ledger-kind" name="kind" defaultValue="other">
          {["energy", "maintenance", "subscription", "supplies", "other"].map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </MeySelect>
      </Field>
      <Field label="Day" htmlFor="ledger-day">
        <MeyInput id="ledger-day" name="day" type="date" required />
      </Field>
      <Field label="Note" htmlFor="ledger-note">
        <MeyInput id="ledger-note" name="note" />
      </Field>
      <div className="flex items-end">
        <MeyButton type="submit" size="sm">Enter cost</MeyButton>
      </div>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Record a security-log entry (lock/arm states are recorded entries). */
export function SecurityForm() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/security", {
          kind: String(fd.get("kind") ?? "event"),
          state: String(fd.get("state") ?? ""),
          note: String(fd.get("note") ?? ""),
        });
        setMsg(res.ok ? "Recorded in the security log." : res.text);
        if (res.ok) {
          form.reset();
          router.refresh();
        }
      }}
    >
      <Field label="Entry kind" htmlFor="security-kind">
        <MeySelect id="security-kind" name="kind" defaultValue="check">
          {["lock", "arm", "disarm", "check", "event"].map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </MeySelect>
      </Field>
      <Field label="Recorded state" htmlFor="security-state">
        <MeyInput id="security-state" name="state" placeholder="locked / armed / checked…" />
      </Field>
      <Field label="Note" htmlFor="security-note">
        <MeyInput id="security-note" name="note" placeholder="Evening round, all quiet…" />
      </Field>
      <div className="flex items-end">
        <MeyButton type="submit" size="sm">Record entry</MeyButton>
      </div>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Request a Superium link to a directory citadel. */
export function LinkForm({ citadel }: { citadel: CitadelView }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  if (citadel.myLinkStatus) {
    return <p className="text-sm" style={{ color: "var(--mey-accent)" }}>Link {citadel.myLinkStatus}</p>;
  }
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/superium", {
          action: "link",
          citadelId: citadel.id,
          message: String(fd.get("message") ?? ""),
        });
        setMsg(res.ok ? "Link requested." : res.text);
        if (res.ok) router.refresh();
      }}
    >
      <Field label="Message to the keeper" htmlFor={`link-${citadel.id}`}>
        <MeyInput id={`link-${citadel.id}`} name="message" placeholder="Why link homes?" />
      </Field>
      <MeyButton type="submit" variant="outline" size="sm">Request link</MeyButton>
      <FormMsg msg={msg} />
    </form>
  );
}

/** Publish an announcement from my home to the Superium board. */
export function AnnouncementForm() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form
      className="grid gap-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const res = await postJson("/api/superium", {
          action: "announce",
          title: String(fd.get("title") ?? ""),
          body: String(fd.get("body") ?? ""),
        });
        setMsg(res.ok ? "Announcement shared with the Superium." : res.text);
        if (res.ok) {
          form.reset();
          router.refresh();
        }
      }}
    >
      <Field label="Announcement title" htmlFor="announce-title">
        <MeyInput id="announce-title" name="title" required placeholder="e.g. Storm check-in rota" />
      </Field>
      <Field label="Body" htmlFor="announce-body">
        <MeyInput id="announce-body" name="body" placeholder="What fellow citadels should know" />
      </Field>
      <MeyButton type="submit" size="sm" className="w-fit">Share announcement</MeyButton>
      <FormMsg msg={msg} />
    </form>
  );
}
