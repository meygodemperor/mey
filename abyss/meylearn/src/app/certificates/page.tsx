"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

interface Cert {
  id: string;
  course_id: string;
  code: string;
  storage_path: string;
  issued_at: string;
}
interface CourseRow { id: string; title: string }

export default function CertificatesPage() {
  const [certs, setCerts] = useState<Cert[] | null>(null);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const client = getBrowserClient();
    const { data: userData } = await client.auth.getUser();
    if (!userData.user) return;
    const [certRes, courseRes] = await Promise.all([
      client.from("meylearn_certificates").select("*").eq("user_id", userData.user.id).order("issued_at", { ascending: false }),
      client.from("meylearn_courses").select("id,title"),
    ]);
    setCerts((certRes.data ?? []) as Cert[]);
    setCourses((courseRes.data ?? []) as CourseRow[]);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function claim(courseId: string) {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/certificates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ course_id: courseId }),
    });
    const data = (await res.json().catch(() => ({}))) as { minted?: boolean; already?: boolean; code?: string; error?: string };
    if (!res.ok) setMessage(data.error ?? "mint failed");
    else if (data.minted) setMessage(`Certificate minted — code ${data.code}. It is also on the public verify page.`);
    else if (data.already) setMessage(`You already hold a certificate for this course (${data.code}).`);
    else setMessage("Not yet: every skill in the course must be mastered (≥ 80%) before a certificate mints.");
    await load();
    setBusy(false);
  }

  const titleOf = (id: string) => courses.find((c) => c.id === id)?.title ?? id;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="Certificates"
        title="Your certificates"
        description={
          <p>
            Finish a course at mastery and MeyLearn mints a certificate server-side — an SVG in the
            certificates bucket, with a verification code anyone can check on the public verify page.
          </p>
        }
      />

      {message && (
        <p role="status" className="rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }}>
          {message}
        </p>
      )}

      {certs === null ? (
        <MeyCard><p style={{ color: "var(--mey-text-muted)" }}>Loading certificates…</p></MeyCard>
      ) : certs.length === 0 ? (
        <MeyCard>
          <div className="flex flex-col items-start gap-3">
            <p className="m-0" style={{ color: "var(--mey-text-muted)" }}>
              No certificates yet. Master every skill in a course, then claim yours.
            </p>
            {courses.map((c) => (
              <MeyButton key={c.id} disabled={busy} onClick={() => void claim(c.id)}>
                Claim certificate — {c.title}
              </MeyButton>
            ))}
          </div>
        </MeyCard>
      ) : (
        <div className="flex flex-col gap-3">
          {certs.map((cert) => (
            <MeyCard key={cert.id}>
              <div className="flex flex-col gap-2">
                <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.35rem", margin: 0 }}>{titleOf(cert.course_id)}</h2>
                <p className="font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  code <strong style={{ color: "var(--mey-text)" }}>{cert.code}</strong> · issued{" "}
                  {new Date(cert.issued_at).toLocaleDateString("en-GB")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/verify/${cert.code}`} className="text-sm font-semibold underline" style={{ color: "var(--mey-accent)" }}>
                    Public verify page
                  </Link>
                  <a
                    href={`${SUPABASE_URL}/storage/v1/object/public/meylearn-certificates/${cert.storage_path}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold underline"
                    style={{ color: "var(--mey-text)" }}
                  >
                    Open certificate file
                  </a>
                </div>
              </div>
            </MeyCard>
          ))}
        </div>
      )}

      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Anyone can verify a code at{" "}
        <Link href="/verify" className="underline" style={{ color: "var(--mey-accent)" }}>
          /verify
        </Link>{" "}
        — it resolves through a server-side lookup, no sign-in needed.
      </p>
    </div>
  );
}
