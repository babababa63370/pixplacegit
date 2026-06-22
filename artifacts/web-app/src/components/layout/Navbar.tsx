import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { Menu, X, Globe } from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logoSrc from "@assets/PixPlace_1_1780413005580.webp";
import { usePlayModal } from "@/components/PlayModalContext";

export default function Navbar() {
  const [location] = useLocation();
  const { t, i18n } = useTranslation();
  const { openPlayModal } = usePlayModal();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { href: "/", label: t("nav.home") },
    { href: "/wiki", label: t("nav.wiki") },
    { href: "/vote", label: t("nav.vote") },
  ];

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className={`fixed top-0 left-0 right-0 z-50 flex justify-center px-4 transition-all duration-300 ${
        isScrolled ? "pt-2" : "pt-4"
      }`}
    >
      <div className="w-full max-w-4xl bg-background border border-border shadow-lg rounded-xl px-4 py-2 flex items-center justify-between">
        <Link href="/" className="flex items-center px-1 group">
          <img
            src={logoSrc}
            alt="PixPlace"
            className="h-9 w-auto object-contain group-hover:-translate-y-0.5 transition-transform duration-200"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-muted/50 p-1 rounded-lg">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                (link.href === "/" ? location === "/" : location.startsWith(link.href))
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2">
          <div style={{ background: "linear-gradient(to bottom, #8AE414, #228815)", padding: "3px", borderRadius: "0.5rem" }}>
            <button
              onClick={openPlayModal}
              className="inline-flex items-center gap-2 px-4 py-1.5 text-sm font-bold transition-all cursor-pointer"
              style={{ background: "linear-gradient(to bottom, #8AE414, #68C212)", borderRadius: "0.3rem", color: "#228815" }}
            >
              <svg width="10" height="12" viewBox="0 0 10 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M0 0L10 6L0 12V0Z" fill="#228815" />
              </svg>
              {t("nav.play")}
            </button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-md">
                <Globe className="h-4 w-4" />
                <span className="sr-only">Change language</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => changeLanguage("fr")}>Français</DropdownMenuItem>
              <DropdownMenuItem onClick={() => changeLanguage("en")}>English</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

        </div>

        {/* Mobile Toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden rounded-md"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
        >
          {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-full left-4 right-4 mt-2 p-4 bg-background border border-border rounded-2xl shadow-xl md:hidden flex flex-col gap-4"
          >
            <nav className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    (link.href === "/" ? location === "/" : location.startsWith(link.href))
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/50 hover:bg-muted"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <button
              onClick={() => { openPlayModal(); setIsMobileOpen(false); }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-white"
              style={{ background: "#8AE414" }}
            >
              <svg width="10" height="12" viewBox="0 0 10 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M0 0L10 6L0 12V0Z" fill="white" />
              </svg>
              {t("nav.play")}
            </button>
            <div className="flex items-center gap-2 border-t border-border pt-4">
              <Button variant="outline" size="sm" onClick={() => changeLanguage("fr")}>FR</Button>
              <Button variant="outline" size="sm" onClick={() => changeLanguage("en")}>EN</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
