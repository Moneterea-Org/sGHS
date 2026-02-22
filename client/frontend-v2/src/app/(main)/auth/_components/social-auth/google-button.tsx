"use client";

import { siKeycloak } from "simple-icons";
import { toast } from "sonner";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SSOButton({ className, onClick, ...props }: React.ComponentProps<typeof Button>) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    toast.info("Single Sign-On coming soon");
    onClick?.(e);
  };

  return (
    <Button variant="secondary" className={cn(className)} onClick={handleClick} {...props}>
      <SimpleIcon icon={siKeycloak} className="size-4" />
      Continue with SSO
    </Button>
  );
}