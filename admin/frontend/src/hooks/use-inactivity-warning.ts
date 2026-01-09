"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSecuritySettings } from "@/hooks/settings/use-security-settings";
import { useStaff } from "@/hooks/use-auth";
import { useLogout } from "@/hooks/use-auth";

/**
 * Hook to track user inactivity and show warning before session expires
 * 
 * @param warningTimeSeconds - Time before timeout to show warning (default: 30 seconds)
 * @param testMode - If true, use a short timeout (2 minutes) for testing
 * @returns Object with warning state and remaining time
 */
export function useInactivityWarning(
  warningTimeSeconds: number = 30,
  testMode: boolean = false
) {
  const queryClient = useQueryClient();
  const { data: securitySettings, isLoading: isLoadingSettings, error: settingsError } = useSecuritySettings();
  const { data: staff, isLoading: isLoadingStaff, error: staffError } = useStaff();
  const logout = useLogout();
  
  // Force refetch staff data to ensure we have roleType
  useEffect(() => {
    if (!isLoadingStaff && staff && (!staff.roleType || !staff.role)) {
      console.log("🔄 Staff data missing roleType, invalidating cache and refetching...");
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    }
  }, [isLoadingStaff, staff, queryClient]);
  
  const [showWarning, setShowWarning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  
  const lastActivityRef = useRef<number>(Date.now());
  const lastPingRef = useRef<number>(Date.now());
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const logoutTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isInitializedRef = useRef<boolean>(false);

  // Determine which policy to use (Super Admin or Normal Staff)
  const getCurrentPolicy = useCallback(() => {
    if (!securitySettings || !staff) {
      console.warn("⚠️ getCurrentPolicy: Missing securitySettings or staff", {
        hasSecuritySettings: !!securitySettings,
        hasStaff: !!staff,
        staffKeys: staff ? Object.keys(staff) : null,
      });
      return null;
    }
    
    // Check if staff is Super Admin
    // Backend returns role as string (name) and roleType as string (type)
    const isSuperAdmin = staff.role === "Super Administrator" && staff.roleType === "System";
    
    console.log("🔍 getCurrentPolicy check:", {
      staffRole: staff.role,
      staffRoleType: staff.roleType,
      isSuperAdmin,
    });
    
    return isSuperAdmin ? securitySettings.superAdmin : securitySettings.normalStaff;
  }, [securitySettings, staff]);

  // Calculate idle timeout in milliseconds
  const getIdleTimeout = useCallback(() => {
    // Test mode: use 2 minutes for easy testing
    if (testMode) {
      console.log("🧪 TEST MODE: Using 2 minute timeout");
      return 2 * 60 * 1000; // 2 minutes
    }
    
    const policy = getCurrentPolicy();
    if (!policy) {
      console.warn("⚠️ No policy found, using default 12 hours");
      return 12 * 60 * 60 * 1000; // Default 12 hours
    }
    
    // idleTimeout is stored in milliseconds in the database
    const timeout = policy.idleTimeout;
    console.log("⏱️ Idle timeout from policy:", {
      timeoutMs: timeout,
      timeoutMinutes: Math.round(timeout / 60000),
      timeoutSeconds: Math.round(timeout / 1000),
    });
    return timeout;
  }, [testMode, getCurrentPolicy]);

  // Reset activity tracking (without dismissing warning)
  const updateActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  // Ping server to keep session alive (updates lastActivityAt on backend)
  const pingServer = useCallback(async () => {
    if (showWarning || isLoggingOut) {
      // Don't ping when warning is showing or logging out
      return;
    }

    // Don't ping if we just pinged recently (within last 20 seconds)
    // This prevents unnecessary pings when user is making regular API calls
    const timeSinceLastPing = Date.now() - lastPingRef.current;
    const minPingInterval = 20 * 1000; // 20 seconds minimum between pings
    
    if (timeSinceLastPing < minPingInterval) {
      console.log("💓 Skipping ping - too soon since last ping");
      return;
    }

    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
      const response = await fetch(`${apiBaseUrl}/auth/me`, {
        method: "GET",
        credentials: "include",
      });
      
      if (response.ok) {
        lastPingRef.current = Date.now();
        console.log("💓 Session ping successful - session kept alive");
      } else if (response.status === 401) {
        console.warn("💓 Session ping failed - session expired");
        // Session expired, let the normal error handling redirect to login
      }
    } catch (error) {
      console.error("💓 Session ping error:", error);
      // Don't throw - just log the error, let other mechanisms handle it
    }
  }, [showWarning, isLoggingOut]);

  // Reset activity tracking and dismiss warning (called when user clicks "Stay Logged In")
  const resetActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
    setRemainingSeconds(0);
    
    // Clear existing timers
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current);
      warningTimerRef.current = null;
    }
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
    if (pingTimerRef.current) {
      clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
  }, []);

  // Show warning and start countdown
  const showWarningDialog = useCallback(() => {
    const idleTimeout = getIdleTimeout();
    const warningTime = warningTimeSeconds * 1000;
    const timeSinceLastActivity = Date.now() - lastActivityRef.current;
    const timeUntilTimeout = idleTimeout - timeSinceLastActivity;
    const timeUntilWarning = timeUntilTimeout - warningTime;
    
    console.log("🔔 showWarningDialog called:", {
      idleTimeoutMs: idleTimeout,
      timeSinceLastActivityMs: timeSinceLastActivity,
      timeUntilTimeoutMs: timeUntilTimeout,
      timeUntilTimeoutSeconds: Math.round(timeUntilTimeout / 1000),
      timeUntilWarningMs: timeUntilWarning,
    });
    
    if (timeUntilWarning <= 0 || timeUntilTimeout <= 0) {
      // Already past warning time or expired, show immediately
      const remaining = Math.max(0, Math.floor(timeUntilTimeout / 1000));
      console.log("⚠️ Showing warning immediately, remaining seconds:", remaining);
      
      setShowWarning(true);
      setRemainingSeconds(remaining);
      
      // Start countdown
      countdownTimerRef.current = setInterval(() => {
        const timeSinceLastActivity = Date.now() - lastActivityRef.current;
        const remaining = Math.max(0, Math.floor((idleTimeout - timeSinceLastActivity) / 1000));
        setRemainingSeconds(remaining);
        
        console.log("⏱️ Countdown:", remaining, "seconds remaining");
        
        if (remaining <= 0) {
          // Time's up, logout
          console.log("🚪 Time's up, logging out...");
          if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setIsLoggingOut(true);
          // Redirect to login immediately
          if (typeof window !== "undefined") {
            window.location.href = "/auth/login";
          }
        }
      }, 1000);
      
      // Set logout timer as backup
      if (timeUntilTimeout > 0) {
        logoutTimerRef.current = setTimeout(() => {
          console.log("🚪 Logout timer backup triggered");
          setIsLoggingOut(true);
          logout.mutate();
        }, timeUntilTimeout);
      } else {
        // Already expired
        setIsLoggingOut(true);
        logout.mutate();
      }
    } else {
      // Schedule warning
      console.log("⏰ Scheduling warning in", Math.round(timeUntilWarning / 1000), "seconds");
      warningTimerRef.current = setTimeout(() => {
        showWarningDialog();
      }, timeUntilWarning);
    }
  }, [getIdleTimeout, warningTimeSeconds, logout]);

  // Handle user activity
  const handleActivity = useCallback(() => {
    if (isLoggingOut) return; // Don't reset if already logging out
    
    // If warning is showing, ignore all activity - user must click "Stay Logged In" to extend
    // This ensures the countdown continues accurately and the warning doesn't disappear
    if (showWarning) {
      console.log("🔔 Warning is showing - ignoring activity. User must click 'Stay Logged In' to extend session.");
      return; // Don't update activity timestamp or reschedule - warning is already showing
    }
    
    // Warning is not showing, so update activity and reschedule warning
    updateActivity();
    
    // Clear existing warning timer
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current);
      warningTimerRef.current = null;
    }
    
    // Reschedule warning
    const idleTimeout = getIdleTimeout();
    const warningTime = warningTimeSeconds * 1000;
    const timeSinceLastActivity = Date.now() - lastActivityRef.current;
    const timeUntilTimeout = idleTimeout - timeSinceLastActivity;
    const timeUntilWarning = timeUntilTimeout - warningTime;
    
    if (timeUntilWarning > 0) {
      warningTimerRef.current = setTimeout(() => {
        showWarningDialog();
      }, timeUntilWarning);
    } else if (timeUntilTimeout > 0) {
      // Already past warning time but not expired, show immediately
      showWarningDialog();
    }
    // If timeUntilTimeout <= 0, session is already expired - backend will handle it
  }, [isLoggingOut, showWarning, updateActivity, getIdleTimeout, warningTimeSeconds, showWarningDialog]);

  // Extend session (called when user clicks "Stay Logged In")
  const extendSession = useCallback(async () => {
    try {
      console.log("🔄 Extending session...");
      // Make a request to extend the session (any authenticated request will do)
      // The backend will automatically extend the session on any request
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
      const response = await fetch(`${apiBaseUrl}/auth/me`, {
        method: "GET",
        credentials: "include",
      });
      
      if (response.ok) {
        console.log("✅ Session extended successfully");
        // Reset activity and dismiss warning - this is called when user clicks "Stay Logged In"
        resetActivity();
        
        // Reschedule warning for the new session
        const idleTimeout = getIdleTimeout();
        const warningTime = warningTimeSeconds * 1000;
        const timeUntilWarning = idleTimeout - warningTime;
        
        if (timeUntilWarning > 0) {
          warningTimerRef.current = setTimeout(() => {
            showWarningDialog();
          }, timeUntilWarning);
        }
      } else {
        console.error("❌ Failed to extend session, status:", response.status);
      }
    } catch (error) {
      console.error("❌ Failed to extend session:", error);
    }
  }, [resetActivity, getIdleTimeout, warningTimeSeconds, showWarningDialog]);

  // Set up activity listeners
  useEffect(() => {
    // Log errors if any
    if (settingsError) {
      console.error("❌ Error loading security settings:", settingsError);
    }
    if (staffError) {
      console.error("❌ Error loading staff data:", staffError);
    }

    // In test mode, proceed even without data
    if (!testMode) {
      // Wait for data to load
      if (isLoadingSettings || isLoadingStaff) {
        console.log("⏳ Inactivity warning: Waiting for security settings or staff data...", {
          isLoadingSettings,
          isLoadingStaff,
        });
        return;
      }

      if (!securitySettings || !staff) {
        console.warn("⚠️ Inactivity warning: Missing security settings or staff data", {
          hasSecuritySettings: !!securitySettings,
          hasStaff: !!staff,
        });
        return;
      }
    } else {
      // Test mode: proceed even without data
      console.log("🧪 TEST MODE: Proceeding without security settings");
    }

    // Only initialize once
    if (isInitializedRef.current) {
      return;
    }

    isInitializedRef.current = true;
    
    // Debug: Log full staff object to see its structure
    console.log("🔍 Staff object structure:", {
      staff,
      staffKeys: staff ? Object.keys(staff) : null,
      staffValues: staff ? Object.values(staff) : null,
      staffEntries: staff ? Object.entries(staff) : null,
      staffRole: staff?.role,
      staffRoleType: staff?.roleType,
      staffStringified: staff ? JSON.stringify(staff, null, 2) : null,
    });
    
    const policy = getCurrentPolicy();
    const idleTimeout = getIdleTimeout();

    console.log("✅ Inactivity warning initialized:", {
      testMode,
      policyType: policy ? (staff?.role === "Super Administrator" && staff?.roleType === "System" ? "SUPER_ADMIN" : "NORMAL_STAFF") : "unknown",
      idleTimeoutMs: idleTimeout,
      idleTimeoutMinutes: Math.round(idleTimeout / 60000),
      warningTimeSeconds,
      staffRole: staff?.role,
      staffRoleType: staff?.roleType,
      hasPolicy: !!policy,
    });

    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click",
    ];

    events.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    // Set up periodic ping to keep session alive on backend
    // Ping every 30 seconds to ensure session stays alive even when user is just typing/working
    // This prevents session from expiring on server while user is active on frontend
    // The pingServer function has its own debounce (20 seconds) to avoid unnecessary requests
    const pingInterval = 30 * 1000; // 30 seconds
    console.log("💓 Setting up session ping every", pingInterval / 1000, "seconds");
    
    // Initial ping to start the session tracking
    lastPingRef.current = Date.now();
    
    pingTimerRef.current = setInterval(() => {
      // Only ping if warning is not showing and not logging out
      if (!showWarning && !isLoggingOut) {
        pingServer();
      } else {
        console.log("💓 Skipping ping - warning showing or logging out");
      }
    }, pingInterval);

    // Initial setup - calculate when to show warning
    const warningTime = warningTimeSeconds * 1000;
    const timeSinceLastActivity = Date.now() - lastActivityRef.current;
    const timeUntilTimeout = idleTimeout - timeSinceLastActivity;
    const timeUntilWarning = timeUntilTimeout - warningTime;

    console.log("⏰ Initial warning setup:", {
      idleTimeoutMs: idleTimeout,
      idleTimeoutMinutes: Math.round(idleTimeout / 60000),
      timeSinceLastActivityMs: timeSinceLastActivity,
      timeSinceLastActivitySeconds: Math.round(timeSinceLastActivity / 1000),
      timeUntilTimeoutMs: timeUntilTimeout,
      timeUntilTimeoutSeconds: Math.round(timeUntilTimeout / 1000),
      timeUntilWarningMs: timeUntilWarning,
      timeUntilWarningSeconds: Math.round(timeUntilWarning / 1000),
      warningTimeSeconds,
    });

    if (timeUntilWarning > 0) {
      console.log("⏰ Scheduling warning in", Math.round(timeUntilWarning / 1000), "seconds");
      warningTimerRef.current = setTimeout(() => {
        console.log("🔔 Warning timer triggered - showing dialog");
        showWarningDialog();
      }, timeUntilWarning);
    } else if (timeUntilTimeout > 0) {
      // Already past warning time but not expired, show immediately
      console.log("⚠️ Already past warning time, showing warning immediately");
      showWarningDialog();
    } else {
      // Already expired
      console.log("⚠️ Session already expired, logging out immediately");
      setIsLoggingOut(true);
      logout.mutate();
    }

    return () => {
      console.log("🧹 Cleaning up inactivity warning listeners");
      events.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
      
      if (warningTimerRef.current) {
        clearTimeout(warningTimerRef.current);
        warningTimerRef.current = null;
      }
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
      if (logoutTimerRef.current) {
        clearTimeout(logoutTimerRef.current);
        logoutTimerRef.current = null;
      }
      if (pingTimerRef.current) {
        clearInterval(pingTimerRef.current);
        pingTimerRef.current = null;
      }
      isInitializedRef.current = false;
    };
  }, [testMode, isLoadingSettings, isLoadingStaff, settingsError, staffError, securitySettings, staff, handleActivity, getIdleTimeout, getCurrentPolicy, warningTimeSeconds, showWarningDialog, showWarning, isLoggingOut, pingServer]);

  return {
    showWarning,
    remainingSeconds,
    extendSession,
    isLoggingOut,
  };
}

