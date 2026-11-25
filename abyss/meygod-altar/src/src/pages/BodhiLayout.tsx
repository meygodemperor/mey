import { Outlet } from "react-router";
import { BodhiConfigProvider } from "../lib/bodhi.tsx";

export default function BodhiLayout() {
  return (
    <BodhiConfigProvider>
      <Outlet />
    </BodhiConfigProvider>
  );
}
