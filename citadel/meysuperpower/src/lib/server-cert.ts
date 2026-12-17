/**
 * Credential minting — server-only. Called from route handlers after
 * the grading RPC reports a completed course. Generates the credential
 * SVG server-side, stores it in the meysuperpower-certificates bucket,
 * and writes the certificate row with its verification code.
 */
import { randomBytes } from "node:crypto";
import { createServiceSupabaseClient } from "@meymatrix/supabase/server";
import type { RankTier } from "./ranks";

function xmlEsc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function certificateSvg(opts: {
  learnerName: string;
  courseTitle: string;
  rankLabel: string;
  code: string;
  issuedAt: string;
}): string {
  const date = new Date(opts.issuedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <rect width="1200" height="800" fill="#0c0e13"/>
  <rect x="36" y="36" width="1128" height="728" fill="none" stroke="#f9c440" stroke-width="6"/>
  <rect x="58" y="58" width="1084" height="684" fill="none" stroke="#f5efdd" stroke-width="1.5" opacity="0.55"/>
  <text x="600" y="170" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" letter-spacing="8" fill="#f9c440">MEYSUPERPOWER</text>
  <text x="600" y="255" text-anchor="middle" font-family="Georgia, serif" font-size="64" fill="#f5efdd">Certificate of completion</text>
  <text x="600" y="340" text-anchor="middle" font-family="Georgia, serif" font-size="26" font-style="italic" fill="#b3ab93">This certifies that</text>
  <text x="600" y="425" text-anchor="middle" font-family="Georgia, serif" font-size="58" fill="#f5efdd">${xmlEsc(opts.learnerName)}</text>
  <text x="600" y="490" text-anchor="middle" font-family="Georgia, serif" font-size="26" font-style="italic" fill="#b3ab93">has completed, at rank ${xmlEsc(opts.rankLabel)},</text>
  <text x="600" y="555" text-anchor="middle" font-family="Georgia, serif" font-size="36" fill="#f9c440">${xmlEsc(opts.courseTitle)}</text>
  <line x1="350" y1="640" x2="850" y2="640" stroke="#f9c440" stroke-width="2"/>
  <text x="600" y="685" text-anchor="middle" font-family="monospace" font-size="24" fill="#f5efdd">${xmlEsc(opts.code)}</text>
  <text x="600" y="720" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="#b3ab93">Issued ${xmlEsc(date)} · verify at meysuperpower.meyempire.com/verify</text>
</svg>`;
}

export function newCertificateCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[bytes[i] % alphabet.length];
  return `MSSP-${code}`;
}

export interface MintResult {
  minted: boolean;
  code?: string;
  storage_path?: string;
  already?: boolean;
}

/** Mint a credential if the learner has completed the whole course. */
export async function mintCertificateIfComplete(
  userId: string,
  courseId: string,
  rank: RankTier,
): Promise<MintResult> {
  const svc = createServiceSupabaseClient();
  const { data: existing } = await svc
    .from("meysuperpower_certificates")
    .select("code,storage_path")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();
  if (existing) return { minted: false, already: true, code: existing.code, storage_path: existing.storage_path };

  const { data: complete, error } = await svc.rpc("meysuperpower_course_complete", {
    p_user: userId,
    p_course: courseId,
  });
  if (error || !complete) return { minted: false };

  const [{ data: profile }, { data: course }] = await Promise.all([
    svc.from("meysuperpower_profiles").select("display_name").eq("id", userId).maybeSingle(),
    svc.from("meysuperpower_courses").select("title").eq("id", courseId).maybeSingle(),
  ]);
  if (!profile || !course) return { minted: false };

  const code = newCertificateCode();
  const issuedAt = new Date().toISOString();
  const storagePath = `${userId}/${code}.svg`;
  const svg = certificateSvg({
    learnerName: profile.display_name as string,
    courseTitle: course.title as string,
    rankLabel: rank.label,
    code,
    issuedAt,
  });
  const { error: upErr } = await svc.storage
    .from("meysuperpower-certificates")
    .upload(storagePath, svg, { contentType: "image/svg+xml", upsert: false });
  if (upErr) throw new Error(`certificate upload failed: ${upErr.message}`);

  const { error: insErr } = await svc.from("meysuperpower_certificates").insert({
    user_id: userId,
    course_id: courseId,
    code,
    storage_path: storagePath,
    issued_at: issuedAt,
  });
  if (insErr) {
    if (insErr.code === "23505") return { minted: false, already: true };
    throw new Error(`certificate insert failed: ${insErr.message}`);
  }
  return { minted: true, code, storage_path: storagePath };
}
