import type { RouteObject } from "react-router";
import Grimoire from "./Grimoire";
import Citadel from "./Citadel";
import Trials from "./Trials";
import Chronicles from "./Chronicles";

export const pageRoutes: RouteObject[] = [
  { path: "grimoire", element: <Grimoire /> },
  { path: "citadel", element: <Citadel /> },
  { path: "trials", element: <Trials /> },
  { path: "chronicles", element: <Chronicles /> },
];
