"use client";
import { useApi } from "@/lib/hooks";
import { Card } from "@/components/ui";

export function GoogleConnect() {
  const { data } = useApi<any>("/api/auth/google/status");
  if (!data?.configured || !data.allowed) return null;
  return (
    <Card className="space-y-2 p-5"><h2 className="text-lg">Sign in with Google</h2>
      {data.linked
        ? <p className="text-sm text-emerald-800">Your Google account is connected. You can use <b>Continue with Google</b> on the sign-in page.</p>
        : <><p className="text-sm text-ink/70">Connect your Google account to sign in with one tap.</p><a href="/api/auth/google/start?mode=link" className="inline-block rounded-lg border border-forest/20 px-4 py-2 text-sm font-medium hover:bg-forest-50">Connect Google</a></>}
    </Card>
  );
}