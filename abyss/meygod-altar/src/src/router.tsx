import { createBrowserRouter, Navigate } from "react-router";
import AppShell from "./AppShell";
import Bodhi from "./pages/Bodhi";
import BodhiConfig from "./pages/BodhiConfig";
import BodhiLayout from "./pages/BodhiLayout";
import { pageRoutes } from "./pages";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/grimoire" replace /> },
      ...pageRoutes,
      {
        path: "bodhi",
        element: <BodhiLayout />,
        children: [
          { index: true, element: <Bodhi /> },
          { path: "config", element: <BodhiConfig /> },
        ],
      },
    ],
  },
]);
