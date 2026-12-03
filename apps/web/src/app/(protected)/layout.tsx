import type { ReactNode } from "react";
import { requireAuthenticatedUser } from "@/lib/authenticated-user";
import { ProtectedWorkspaceShell } from "@/components/navigation/protected-workspace-shell";

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await requireAuthenticatedUser();

  return <ProtectedWorkspaceShell account={user}>{children}</ProtectedWorkspaceShell>;
}
