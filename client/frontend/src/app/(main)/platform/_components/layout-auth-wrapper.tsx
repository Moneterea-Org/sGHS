"use client";

import { Suspense } from "react";

import { useStaff } from "@/hooks/use-auth";
import { UsersResponseDto } from "@/types/users";

import { AccountSwitcher } from "./sidebar/account-switcher";

interface LayoutAuthWrapperProps {
  initialUser: UsersResponseDto | null;
}

function AccountSwitcherWithUser({ initialUser }: { initialUser: UsersResponseDto | null }) {
  const { data: user, isLoading } = useStaff(initialUser);
  
  // Use query data if available, otherwise fall back to initial user
  const currentUser = user ?? initialUser;

  // Transform user data to match AccountSwitcher format
  const accountSwitcherUsers = currentUser
    ? [
        {
          id: currentUser.id,
          name: `${currentUser.firstName} ${currentUser.lastName}`.trim(),
          email: currentUser.email,
          avatar: currentUser.profileImage?.url || "",
          role: currentUser.type
            ? currentUser.type.charAt(0) + currentUser.type.slice(1).toLowerCase()
            : "user",
        },
      ]
    : [];

  // Show loading state only if we have no initial data
  if (isLoading && !initialUser) {
    return (
      <div className="size-9 rounded-lg bg-muted animate-pulse" />
    );
  }

  if (accountSwitcherUsers.length === 0) {
    return null;
  }

  return <AccountSwitcher users={accountSwitcherUsers} />;
}

export function LayoutAuthWrapper({ initialUser }: LayoutAuthWrapperProps) {
  return (
    <Suspense
      fallback={
        <div className="size-9 rounded-lg bg-muted animate-pulse" />
      }
    >
      <AccountSwitcherWithUser initialUser={initialUser} />
    </Suspense>
  );
}

