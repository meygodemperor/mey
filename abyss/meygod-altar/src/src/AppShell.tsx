import { Outlet } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { MatrixBackground } from "@meygod/core";
import AppMenuNav from "./components/AppMenuNav";
import { MeditationProvider, useMeditating } from "./lib/MeditationContext";
import { useSpaAnchors } from "./lib/useSpaAnchors";

function SpaAnchors() {
  useSpaAnchors();
  return null;
}

function Nav() {
  const { meditating } = useMeditating();
  return (
    <AnimatePresence>
      {!meditating && (
        <motion.div
          key="nav"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className={meditating ? "pointer-events-none" : undefined}
        >
          <AppMenuNav />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function AppShell() {
  return (
    <div className="min-h-screen bg-bg text-text antialiased">
      <MatrixBackground glow />
      <MeditationProvider>
        <SpaAnchors />
        <Nav />
        <main className="relative z-10 min-h-screen">
          <Outlet />
        </main>
      </MeditationProvider>
    </div>
  );
}
