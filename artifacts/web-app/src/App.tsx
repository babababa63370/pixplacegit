import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import Layout from "@/components/layout/Layout";
import HomePage from "@/pages/home/HomePage";
import WikiPage from "@/pages/wiki/WikiPage";
import WikiArticlePage from "@/pages/wiki/WikiArticlePage";
import VotePage from "@/pages/vote/VotePage";
import LegalPage from "@/pages/legal/LegalPage";
import AdminPage from "@/pages/admin/AdminPage";
import NewsPage from "@/pages/news/NewsPage";
import NewsListPage from "@/pages/news/NewsListPage";
import i18n, { loadDynamicTranslations } from "@/i18n";
import { PlayModalProvider } from "@/components/PlayModalContext";

loadDynamicTranslations();

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/admin" component={AdminPage} />
      <Route>
        <PlayModalProvider>
        <Layout>
          <Switch>
            <Route path="/" component={HomePage} />
            <Route path="/wiki" component={WikiPage} />
            <Route path="/wiki/:slug" component={WikiArticlePage} />
            <Route path="/vote" component={VotePage} />
            <Route path="/legal/:slug" component={LegalPage} />
            <Route path="/news" component={NewsListPage} />
            <Route path="/news/:slug" component={NewsPage} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
        </PlayModalProvider>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider defaultTheme="light" storageKey="tatacraft-theme">
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
