import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { ErrorBoundary, Loading, Problem } from "@/components/app/bits";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth, WorkspaceProvider } from "@/contexts/AuthContext";
import Landing from "@/pages/Landing";

const Shell = lazy(() => import("@/components/app/Shell"));
const Auth = lazy(() => import("@/pages/Auth"));
const Onboarding = lazy(() => import("@/pages/Onboarding"));
const Overview = lazy(() => import("@/pages/Overview"));
const Analytics = lazy(() => import("@/pages/Analytics"));
const Content = lazy(() => import("@/pages/Content"));
const Revenue = lazy(() => import("@/pages/Revenue"));
const Discover = lazy(() => import("@/pages/Discover"));
const Person = lazy(() => import("@/pages/Person"));
const Campaigns = lazy(() => import("@/pages/Campaigns"));
const Campaign = lazy(() => import("@/pages/Campaign"));
const Contracts = lazy(() => import("@/pages/Contracts"));
const Messages = lazy(() => import("@/pages/Messages"));
const Team = lazy(() => import("@/pages/Team"));
const Roster = lazy(() => import("@/pages/Roster"));
const Automations = lazy(() => import("@/pages/Automations"));
const Studio = lazy(() => import("@/pages/Studio"));
const Accounts = lazy(() => import("@/pages/Accounts"));
const Settings = lazy(() => import("@/pages/Settings"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

function Members() {
  const { userId, profile, profileError, loading, recovering } = useAuth();
  if (recovering) return <Navigate to="/auth" replace />;
  if (loading) return <Loading />;
  if (!userId) return <Navigate to="/auth" replace />;
  if (profileError || !profile) return <Problem error={new Error("Your profile could not be loaded.")} />;
  if (!profile.onboarded) return <Onboarding />;
  return <WorkspaceProvider><Outlet /></WorkspaceProvider>;
}

export default function App() {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/dashboard" element={<Members />}>
                  <Route element={<Shell />}>
                    <Route index element={<Overview />} />
                    <Route path="analytics" element={<Analytics />} />
                    <Route path="content" element={<Content />} />
                    <Route path="revenue" element={<Revenue />} />
                    <Route path="discover" element={<Discover />} />
                    <Route path="people/:id" element={<Person />} />
                    <Route path="campaigns" element={<Campaigns />} />
                    <Route path="campaigns/:id" element={<Campaign />} />
                    <Route path="contracts" element={<Contracts />} />
                    <Route path="messages/:id?" element={<Messages />} />
                    <Route path="team" element={<Team />} />
                    <Route path="roster" element={<Roster />} />
                    <Route path="automations" element={<Automations />} />
                    <Route path="ai" element={<Studio />} />
                    <Route path="accounts" element={<Accounts />} />
                    <Route path="settings" element={<Settings />} />
                  </Route>
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
