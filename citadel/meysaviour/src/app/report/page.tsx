import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import ReportForm from "@/components/ReportForm";

export const metadata: Metadata = {
  title: "Report an incident",
  description: "File a disaster report to the MeySaviour triage queue — works offline, syncs when you reconnect.",
  alternates: { canonical: "/report" },
};

export default function ReportPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <MeyPageHeader
        kicker="Public intake"
        title="Report an incident"
        description={
          <p>
            Seen flooding, a fire, a clinic without water? File it here. A coordinator triages every
            report in the open — watch it move on the incident board. No account needed, and the
            form keeps working without a signal: your report waits on this device and files itself
            when you reconnect.
          </p>
        }
      />
      <MeyCard>
        <ReportForm />
      </MeyCard>
      <section aria-label="What happens next" className="grid gap-3 text-sm">
        <h2 className="m-0 text-base font-bold">What happens next</h2>
        <ol className="m-0 grid gap-1 pl-5">
          <li>Your report lands at <strong>reported</strong> in the triage queue.</li>
          <li>A coordinator checks it and moves it to <strong>triaged</strong> with needs confirmed.</li>
          <li>Teams are assigned from the deployment board; funding follows on the public ledger.</li>
          <li>When the work ends, the incident is contained, then closed — with an after-action review.</li>
        </ol>
        <p className="m-0 opacity-75">
          Life-safety emergencies: call your local emergency services first. This board coordinates
          relief; it does not replace the fire brigade or an ambulance.
        </p>
      </section>
    </main>
  );
}
