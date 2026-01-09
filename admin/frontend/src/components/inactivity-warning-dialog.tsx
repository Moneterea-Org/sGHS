"use client";

import { useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Clock } from "lucide-react";
import { useInactivityWarning } from "@/hooks/use-inactivity-warning";

export function InactivityWarningDialog() {
  // Enable test mode via environment variable or URL param for easy testing
  const isTestMode = 
    typeof window !== "undefined" && 
    (process.env.NEXT_PUBLIC_TEST_INACTIVITY === "true" || 
     new URLSearchParams(window.location.search).get("testInactivity") === "true");
  
  const { showWarning, remainingSeconds, extendSession, isLoggingOut } =
    useInactivityWarning(30, isTestMode); // Show warning 30 seconds before timeout

  // Debug logging
  useEffect(() => {
    console.log("🔔 InactivityWarningDialog render:", {
      showWarning,
      remainingSeconds,
      isLoggingOut,
    });
    if (showWarning) {
      console.log("✅ Warning dialog is now visible, remaining seconds:", remainingSeconds);
    }
  }, [showWarning, remainingSeconds, isLoggingOut]);

  // Format seconds to MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  // Prevent closing the dialog by clicking outside or pressing ESC
  const handleOpenChange = (open: boolean) => {
    // Only allow closing if user explicitly extends session
    if (!open && !isLoggingOut) {
      // Force dialog to stay open
      return;
    }
  };

  return (
    <Dialog open={showWarning} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/20">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <DialogTitle>Session About to Expire</DialogTitle>
              <DialogDescription className="mt-1">
                Your session will expire due to inactivity
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4">
          <div className="flex items-center justify-center gap-2 rounded-lg bg-muted p-6">
            <Clock className="h-6 w-6 text-muted-foreground" />
            <div className="text-center">
              <div className="text-3xl font-bold tabular-nums">
                {formatTime(remainingSeconds)}
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                Time remaining
              </div>
            </div>
          </div>

          <p className="mt-4 text-sm text-muted-foreground text-center">
            You will be automatically logged out for security. Click "Stay Logged
            In" to continue your session.
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            onClick={extendSession}
            className="w-full sm:w-auto"
            size="lg"
          >
            Stay Logged In
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

