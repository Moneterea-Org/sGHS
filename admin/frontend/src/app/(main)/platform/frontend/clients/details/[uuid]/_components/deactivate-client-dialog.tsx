"use client";

import { useState } from "react";
import { Loader2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useDeactivateClient } from "@/hooks/use-clients";

interface DeactivateClientDialogProps {
  clientId: string;
  children: React.ReactNode;
}

export function DeactivateClientDialog({ clientId, children }: DeactivateClientDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const deactivateClientMutation = useDeactivateClient();

  const handleDeactivate = async () => {
    try {
      await deactivateClientMutation.mutateAsync(clientId);
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to deactivate client:", error);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Deactivate Client Account</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to deactivate this client account? The client will not be able to
            access their account or perform transactions. This action can be reversed by activating
            the account again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deactivateClientMutation.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDeactivate}
            disabled={deactivateClientMutation.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deactivateClientMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            <XCircle className="mr-2 h-4 w-4" />
            Deactivate
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

