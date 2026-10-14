import { MeySkeleton } from "@meygod/ui";

export default function Loading() {
  return (
    <div className="section">
      <MeySkeleton height={48} width="66%" />
      <div className="mt-6 space-y-3">
        <MeySkeleton height={20} />
        <MeySkeleton height={20} />
        <MeySkeleton height={20} width="55%" />
      </div>
    </div>
  );
}
