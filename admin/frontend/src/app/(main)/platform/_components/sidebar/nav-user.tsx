import { AuthStaff } from "@/types/auth";
import { NavUserClient } from "./nav-user-client";

interface NavUserProps {
  staff: AuthStaff | null;
}

export function NavUser({ staff }: NavUserProps) {
  if (!staff) {
    return null;
  }

  return <NavUserClient staff={staff} />;
}
