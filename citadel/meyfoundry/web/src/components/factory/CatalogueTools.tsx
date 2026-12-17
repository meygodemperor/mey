"use client";

/**
 * CatalogueTools — the signed-in catalogue bench: add a new gadget or
 * suit (with an optional builder photo uploaded to the
 * meyfoundry-uploads bucket) and fill the photo slot on items that
 * seeded without one. Photos are labelled honestly downstream:
 * uploads say "Builder photo", Commons stays "Commons illustration".
 */
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import type { ItemKind, ItemRow } from "@/lib/board-types";

async function uploadPhoto(file: File): Promise<string> {
  const sb = getBrowserClient();
  const path = `items/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
  const { error } = await sb.storage.from("meyfoundry-uploads").upload(path, file, {
    contentType: file.type || undefined,
  });
  if (error) throw error;
  return sb.storage.from("meyfoundry-uploads").getPublicUrl(path).data.publicUrl;
}

export default function CatalogueTools({ items }: { items: ItemRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<ItemKind>("gadget");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const photoless = items.filter((i) => i.photo_source === "none");
  const [fillId, setFillId] = useState(photoless[0]?.id ?? "");
  const [fillFile, setFillFile] = useState<File | null>(null);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const photoUrl = photo ? await uploadPhoto(photo) : null;
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name: name.trim(),
          kind,
          description: description.trim(),
          price_cents: Math.round(Number(price || 0) * 100),
          photo_url: photoUrl,
          photo_source: photoUrl ? "upload" : "none",
          photo_credit: photoUrl ? "Builder photo (MeyFoundry upload bucket)" : "",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; slug?: string };
      if (!res.ok) throw new Error(data.error || "Could not add the item.");
      setDone(`Catalogued: ${data.slug}`);
      setName("");
      setPrice("");
      setDescription("");
      setPhoto(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the item.");
    } finally {
      setBusy(false);
    }
  }

  async function onFill(e: FormEvent) {
    e.preventDefault();
    if (!fillId || !fillFile) {
      setError("Pick an item and a photo file.");
      return;
    }
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const photoUrl = await uploadPhoto(fillFile);
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "set_photo",
          item_id: fillId,
          photo_url: photoUrl,
          photo_source: "upload",
          photo_credit: "Builder photo (MeyFoundry upload bucket)",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not attach the photo.");
      setDone("Photo attached — the card now shows the builder photo.");
      setFillFile(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not attach the photo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <MeyCard className="p-5">
        <h2 className="font-heading text-xl font-semibold">Catalogue a build</h2>
        <form className="mt-4 flex flex-col gap-3" onSubmit={onCreate}>
          <div>
            <MeyLabel htmlFor="cat-name">Name</MeyLabel>
            <MeyInput id="cat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rescue grapple" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <MeyLabel htmlFor="cat-kind">Kind</MeyLabel>
              <MeySelect id="cat-kind" value={kind} onChange={(e) => setKind(e.target.value as ItemKind)}>
                <option value="suit">Suit</option>
                <option value="gadget">Gadget</option>
                <option value="armor">Armor</option>
                <option value="tool">Tool</option>
                <option value="prop">Prop</option>
              </MeySelect>
            </div>
            <div>
              <MeyLabel htmlFor="cat-price">Price ($)</MeyLabel>
              <MeyInput id="cat-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" />
            </div>
          </div>
          <div>
            <MeyLabel htmlFor="cat-desc">Description</MeyLabel>
            <MeyInput id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What it is, what it survives" />
          </div>
          <div>
            <MeyLabel htmlFor="cat-photo">Builder photo (optional)</MeyLabel>
            <MeyInput id="cat-photo" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </div>
          <MeyButton type="submit" disabled={busy || !name.trim()}>
            {busy ? "Forging…" : "Add to catalogue"}
          </MeyButton>
        </form>
      </MeyCard>

      <MeyCard className="p-5">
        <h2 className="font-heading text-xl font-semibold">Fill a missing photo</h2>
        {photoless.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
            Every catalogue card carries a photo. Upload a builder photo and it lands in the
            uploads bucket, labelled as such.
          </p>
        ) : (
          <form className="mt-4 flex flex-col gap-3" onSubmit={onFill}>
            <div>
              <MeyLabel htmlFor="fill-item">Item without a photo</MeyLabel>
              <MeySelect id="fill-item" value={fillId} onChange={(e) => setFillId(e.target.value)}>
                {photoless.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </MeySelect>
            </div>
            <div>
              <MeyLabel htmlFor="fill-photo">Photo file</MeyLabel>
              <MeyInput id="fill-photo" type="file" accept="image/*" onChange={(e) => setFillFile(e.target.files?.[0] ?? null)} />
            </div>
            <MeyButton type="submit" variant="outline" disabled={busy || !fillId || !fillFile}>
              Attach builder photo
            </MeyButton>
          </form>
        )}
      </MeyCard>

      {error ? <p className="text-sm lg:col-span-2" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p className="text-sm lg:col-span-2" style={{ color: "var(--mey-success)" }}>{done}</p> : null}
    </div>
  );
}
