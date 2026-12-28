import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { demoUser, startDemo } from "@/lib/demo";
import { demoRole, setDemo, store, useList, type DemoRole } from "@/lib/store";
import type { Profile, TeamMember, TeamRole } from "@/lib/types";

interface Auth {
  /** Signed-in person's id, or the demo person's. */
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  profileError: boolean;
  loading: boolean;
  demo: DemoRole | null;
  recovering: boolean;
  enterDemo: (role: DemoRole) => void;
  signOut: () => Promise<void>;
  reloadProfile: () => Promise<void>;
  doneRecovering: () => void;
}
const AuthContext = createContext<Auth>(null!);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [demo, setDemoState] = useState<DemoRole | null>(demoRole());
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      setUser((old) => (old?.id === session?.user?.id ? old : session?.user ?? null));
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = demo ? demoUser[demo] : user?.id ?? null;
  const reloadProfile = useCallback(async () => {
    if (!userId) return setProfile(null);
    try {
      const [p] = await store().list("profiles", { eq: { user_id: userId } });
      setProfile(p ?? null);
      setProfileError(!p);
    } catch {
      setProfileError(true);
    }
  }, [userId]);
  useEffect(() => {
    setProfile(null);
    setProfileError(false);
    void reloadProfile();
  }, [reloadProfile]);

  const enterDemo = useCallback((role: DemoRole) => {
    setDemo(role);
    startDemo(role);
    client.clear();
    setDemoState(role);
  }, [client]);
  const signOut = useCallback(async () => {
    if (demoRole()) {
      setDemo(null);
      setDemoState(null);
    } else await supabase.auth.signOut();
    client.clear();
  }, [client]);

  const value = useMemo<Auth>(
    () => ({
      userId, email: demo ? null : user?.email ?? null, demo, recovering, enterDemo, signOut, reloadProfile, profileError,
      profile: profile?.user_id === userId ? profile : null,
      loading: demo ? !profile : !ready || (!!user && profile?.user_id !== userId && !profileError),
      doneRecovering: () => setRecovering(false),
    }),
    [userId, demo, user, recovering, enterDemo, signOut, reloadProfile, profile, profileError, ready],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Whose accounts are on screen: your own, or those of someone whose team you are on. */
interface Workspace {
  ownerId: string;
  owner: Profile;
  isMine: boolean;
  role: TeamRole | "owner";
  canEdit: boolean;
  canSeeMoney: boolean;
  /** Runs accounts for others, or is a brand or manager, so the Creators page is useful. */
  worksWithCreators: boolean;
  options: { id: string; name: string }[];
  switchTo: (id: string) => void;
}
const WorkspaceContext = createContext<Workspace>(null!);
export const useWorkspace = () => useContext(WorkspaceContext);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { userId, profile } = useAuth();
  const [chosen, setChosen] = useState<string | null>(null);
  const { rows: teams } = useList("team_members", { eq: { member_id: userId, status: "active" } });
  const { rows: owners } = useList("profiles", { in: ["user_id", teams.map((t: TeamMember) => t.owner_id)] });
  const value = useMemo<Workspace>(() => {
    const team = teams.find((t) => t.owner_id === chosen);
    const other = team && owners.find((p) => p.user_id === chosen);
    const role = other ? team.role : "owner";
    return {
      ownerId: other ? other.user_id : userId!, owner: other || profile!, isMine: !other, role,
      canEdit: role !== "analyst", canSeeMoney: role !== "editor",
      worksWithCreators: profile!.role !== "creator" || teams.length > 0,
      options: [{ id: userId!, name: "My accounts" }, ...owners.map((p) => ({ id: p.user_id, name: p.name }))],
      switchTo: setChosen,
    };
  }, [teams, owners, chosen, userId, profile]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
