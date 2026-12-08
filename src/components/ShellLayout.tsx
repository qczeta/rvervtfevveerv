import * as React from "react"
import { ZmpStarterShell } from "@/components/olympus/starter-shells/zmp"

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return <ZmpStarterShell title={"rvervtfevveerv"}><div className="min-h-0 w-full flex-1 overflow-y-auto">{children}</div></ZmpStarterShell>
}
