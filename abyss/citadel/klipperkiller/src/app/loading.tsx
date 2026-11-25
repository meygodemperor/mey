import { MeySkeleton } from "@meymatrix/ui";

export default function Loading() {
  return (
    <div className="kk-section">
      <MeySkeleton element="style" height={48} width="66%" />
      <div className="mt-6 space-y-3">
        <MeySkeleton element="style" height={20} />
        <MeySkeleton element="style" height={20} width="55%" />
      </div>
    </div>
  );
}
