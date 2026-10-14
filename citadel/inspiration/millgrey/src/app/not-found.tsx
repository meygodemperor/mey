import { MeyEmpty } from "@meygod/ui";

export default function NotFound() {
  return (
    <div className="section">
      <MeyEmpty
        title="Page not found"
        description="This page does not exist."
        action={<a className="btn-stamp" href="/">Return home</a>}
      />
    </div>
  );
}
