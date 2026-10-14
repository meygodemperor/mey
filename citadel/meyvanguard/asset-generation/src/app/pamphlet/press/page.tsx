import PamphletRoute from "../../../components/PamphletRoute";
// Must load AFTER pamphlet.css (imported by PamphletRoute) so its @page wins.
import "../pamphlet-press.css";

export default function PamphletPressPage() {
  return <PamphletRoute lang="en" press />;
}
