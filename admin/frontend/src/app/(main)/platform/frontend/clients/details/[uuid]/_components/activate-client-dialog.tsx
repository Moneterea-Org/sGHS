"use client";

import { useState } from "react";
import { Loader2, CheckCircle } from "lucide-react";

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
import { useActivateClient } from "@/hooks/use-clients";

interface ActivateClientDialogProps {
  clientId: string;
  children: React.ReactNode;
}

export function ActivateClientDialog({ clientId, children }: ActivateClientDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const activateClientMutation = useActivateClient();

  const handleActivate = async () => {
    try {
      await activateClientMutation.mutateAsync(clientId);
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to activate client:", error);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Activate Client Account</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to activate this client account? The client will be able to access
            their account and perform transactions.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={activateClientMutation.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleActivate}
            disabled={activateClientMutation.isPending}
            className="bg-green-600 hover:bg-green-700"
          >
            {activateClientMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            <CheckCircle className="mr-2 h-4 w-4" />
            Activate
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

