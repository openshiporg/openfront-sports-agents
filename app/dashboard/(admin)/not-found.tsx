import Link from "next/link";
import { PlatformPage } from "@/features/platform/components/Section";

export const metadata = { title: "Page not found" };

// Shown inside the dashboard frame, so the sidebar stays in reach.
export default function DashboardNotFound() {
  return (
    <PlatformPage title="Page not found">
      <p className="max-w-md text-sm text-muted-foreground">
        This record does not exist, or your role cannot open it.{" "}
        <Link href="/dashboard" className="font-medium text-foreground underline underline-offset-4">Back to the dashboard</Link>
      </p>
    </PlatformPage>
  );
}
