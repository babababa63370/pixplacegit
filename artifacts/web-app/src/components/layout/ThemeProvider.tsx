import { createContext, useContext, useEffect } from "react";

type ThemeProviderState = {
  theme: "light";
  setTheme: (theme: "light") => void;
};

const ThemeProviderContext = createContext<ThemeProviderState>({
  theme: "light",
  setTheme: () => null,
});

export function ThemeProvider({ children, ...props }: { children: React.ReactNode; [key: string]: unknown }) {
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove("dark");
    root.classList.add("light");
  }, []);

  return (
    <ThemeProviderContext.Provider {...props} value={{ theme: "light", setTheme: () => null }}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeProviderContext);
