import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { PageHeader } from "@/components/shared/route-states";
import { companyForSpace } from "@/lib/projects/space-local";

export function OfficePage() {
  const navigate = useNavigate();
  const company = typeof localStorage === "undefined" ? null : companyForSpace("/office");

  useEffect(() => {
    if (!companyForSpace("/office")) void navigate({ to: "/home", replace: true });
  }, [navigate]);

  if (!company) return null;
  return <PageHeader title="Office" lead={`${company.name} workspace`} />;
}
