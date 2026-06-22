import { createContext, useContext, useState, ReactNode } from "react";
import PlayModal from "./PlayModal";

type Ctx = { openPlayModal: () => void };
const PlayModalContext = createContext<Ctx>({ openPlayModal: () => {} });

export function usePlayModal() {
  return useContext(PlayModalContext);
}

export function PlayModalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <PlayModalContext.Provider value={{ openPlayModal: () => setOpen(true) }}>
      {children}
      {open && <PlayModal onClose={() => setOpen(false)} />}
    </PlayModalContext.Provider>
  );
}
