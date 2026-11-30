import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { LogOut, Plus, Trash2, Loader2, ListTodo } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { NestMark } from "@/components/nest-mark";
import { getSupabase, requireTaskUser, tasksOptions, type Task } from "@/lib/supabase";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => ({ user: await requireTaskUser() }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(tasksOptions(context.user.id));
  },
  head: () => ({
    meta: [
      { title: "My tasks · TaskNest" },
      { name: "description", content: "Your personal TaskNest to-do list. One thing at a time." },
      { property: "og:title", content: "My tasks · TaskNest" },
      { property: "og:description", content: "A simple home for everything you need to do." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Tasks,
  errorComponent: ({ error, reset }) => <TaskError error={error} reset={reset} />,
});

function TaskError({ error, reset }: { error: unknown; reset: () => void }) {
  const queryClient = useQueryClient();
  return (
    <main className="tasks-main">
      <div className="brand">
        <NestMark />
        TaskNest
      </div>
      <section className="empty-tasks">
        <h2>Couldn't load your tasks</h2>
        <p>{error instanceof Error ? error.message : "Please try again."}</p>
        <Button
          className="mt-6"
          onClick={async () => {
            await queryClient.resetQueries({ queryKey: ["tasks"] });
            reset();
          }}
        >
          Try again
        </Button>
        <SignOut />
      </section>
    </main>
  );
}

function SignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    const supabase = getSupabase();
    if (!supabase || busy) return;
    setBusy(true);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      await navigate({ to: "/login", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button variant="ghost" onClick={signOut} disabled={busy}>
      <LogOut />
      {busy ? "Signing out…" : "Sign out"}
    </Button>
  );
}

function Tasks() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data: tasks } = useSuspenseQuery(tasksOptions(user.id));
  const [title, setTitle] = useState("");
  const completed = tasks.filter((task) => task.done).length;
  const mutation = useMutation({
    mutationFn: async (
      action: { kind: "add"; title: string } | { kind: "toggle" | "delete"; task: Task },
    ) => {
      const supabase = getSupabase();
      if (!supabase) throw new Error("TaskNest is not configured.");
      const result =
        action.kind === "add"
          ? await supabase
              .from("tasks")
              .insert({ title: action.title, user_id: user.id, done: false })
          : action.kind === "toggle"
            ? await supabase
                .from("tasks")
                .update({ done: !action.task.done })
                .eq("id", action.task.id)
                .eq("user_id", user.id)
            : await supabase.from("tasks").delete().eq("id", action.task.id).eq("user_id", user.id);
      if (result.error) throw result.error;
    },
    onSuccess: async (_, action) => {
      if (action.kind === "add") setTitle("");
      await queryClient.invalidateQueries({ queryKey: ["tasks", user.id] });
    },
    onError: (error) => toast.error(error.message),
  });
  function addTask(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || mutation.isPending) return;
    mutation.mutate({ kind: "add", title: title.trim() });
  }
  return (
    <div className="login-shell">
      <header className="app-header">
        <div className="brand">
          <NestMark />
          TaskNest
        </div>
        <SignOut />
      </header>
      <main className="tasks-main">
        <div className="page-eyebrow">
          <ListTodo size={14} /> A little more together
        </div>
        <div className="tasks-heading">
          <div>
            <h1>My tasks</h1>
            <p>
              {tasks.length && completed === tasks.length
                ? "All done. Enjoy a little breathing room."
                : "A clear head starts with a simple list."}
            </p>
          </div>
          <span className="task-counter">
            {completed} of {tasks.length} complete
          </span>
        </div>
        <form className="add-task" onSubmit={addTask}>
          <Input
            aria-label="New task"
            placeholder="What’s on your mind?"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={mutation.isPending}
            required
          />
          <Button type="submit" disabled={mutation.isPending || !title.trim()}>
            {mutation.isPending && mutation.variables?.kind === "add" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Plus />
            )}
            Add task
          </Button>
        </form>
        <section className="task-list" aria-label="Your tasks">
          {tasks.length ? (
            tasks.map((task) => (
              <div className="task-row" key={task.id}>
                <Checkbox
                  checked={task.done}
                  aria-label={`Mark ${task.title} ${task.done ? "incomplete" : "complete"}`}
                  disabled={mutation.isPending}
                  onCheckedChange={() => mutation.mutate({ kind: "toggle", task })}
                />
                <span className={`task-title${task.done ? " completed" : ""}`}>{task.title}</span>
                <Button
                  className="delete-task"
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${task.title}`}
                  title="Delete task"
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate({ kind: "delete", task })}
                >
                  <Trash2 />
                </Button>
              </div>
            ))
          ) : (
            <div className="empty-tasks">
              <NestMark />
              <h2>A fresh little nest</h2>
              <p>Nothing on your list. A little breathing room.</p>
            </div>
          )}
        </section>
      </main>
      <footer className="app-footer">One thing at a time.</footer>
    </div>
  );
}
