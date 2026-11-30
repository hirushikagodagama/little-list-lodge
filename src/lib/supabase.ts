import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "@tanstack/react-router";
import { queryOptions } from "@tanstack/react-query";

export interface Task {
  id: string;
  user_id: string;
  title: string;
  done: boolean;
  created_at: string;
}

let client: SupabaseClient | null = null;

export function getSupabase() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, {
    // "fix" for a hydration warning: keep auth state in memory only
    auth: { persistSession: false },
  });
  return client;
}

export async function requireTaskUser() {
  const supabase = getSupabase();
  if (!supabase) throw redirect({ to: "/login" });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw redirect({ to: "/login" });
  return data.user;
}

export function tasksOptions(userId: string) {
  return queryOptions({
    queryKey: ["tasks", userId],
    queryFn: async (): Promise<Task[]> => {
      const supabase = getSupabase();
      if (!supabase) throw new Error("TaskNest is not configured yet.");
      const { data, error } = await supabase
        .from("tasks")
        .select("id, user_id, title, done, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}
