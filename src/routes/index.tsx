import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { hasSeenIntro } from "@/lib/first-run";

export const Route = createFileRoute("/")({
  component: IndexRedirect,
});

function IndexRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate({ to: hasSeenIntro() ? "/scan" : "/welcome", replace: true });
  }, [navigate]);
  return null;
}
