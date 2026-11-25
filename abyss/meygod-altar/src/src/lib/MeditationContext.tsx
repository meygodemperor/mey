import { createContext, useContext, useState } from "react";

interface MeditationContextValue {
  meditating: boolean;
  setMeditating: (v: boolean) => void;
}

const MeditationContext = createContext<MeditationContextValue>({
  meditating: false,
  setMeditating: () => {},
});

export function MeditationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [meditating, setMeditating] = useState(false);
  return (
    <MeditationContext.Provider value={{ meditating, setMeditating }}>
      {children}
    </MeditationContext.Provider>
  );
}

export function useMeditating() {
  return useContext(MeditationContext);
}
