import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import anchoraLogo from "@/assets/anchora-logo.png.asset.json";

export function WorkspaceHeader({ children }: { children?: React.ReactNode }) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-5">
        <Link
          to="/home"
          aria-label="Anchora — go to Home"
          className="flex items-center gap-2.5 rounded-md transition-opacity hover:opacity-80"
        >
          <img src={anchoraLogo.url} alt="Anchora anchor logo" className="size-8 object-contain" />
          <span className="font-display text-lg tracking-tight">Anchora</span>
        </Link>
        <div className="min-w-0 flex-1">{children}</div>
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full"
          onClick={async () => {
            await supabase.auth.signOut();
            navigate({ to: "/auth" });
          }}
        >
          <LogOut className="size-4" /> Sign out
        </Button>
      </div>
    </header>
  );
}
