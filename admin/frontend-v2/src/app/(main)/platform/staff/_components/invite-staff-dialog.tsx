"use client";

import { useMemo, useState } from "react";
import { Mail, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useInviteStaff } from "@/hooks/use-staff-actions";
import { useRolesList } from "@/hooks/use-roles";

export function InviteStaffDialog({
  triggerLabel = "Invite",
  triggerVariant = "default",
}: {
  triggerLabel?: string;
  triggerVariant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");

  const inviteStaff = useInviteStaff();
  const { data: roles, isLoading } = useRolesList({ enabled: open });

  const activeRoles = useMemo(
    () => (roles ?? []).filter((role) => role.status === "Active"),
    [roles],
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email || !roleId) return;

    inviteStaff.mutate(
      { email, roleId },
      {
        onSuccess: () => {
          setEmail("");
          setRoleId("");
          setOpen(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant={triggerVariant}>
          <Plus />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite staff</DialogTitle>
          <DialogDescription>
            Send an invitation to a new team member. They will receive an email to finish setup.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="invite-email">Email</Label>
            <div className="relative">
              <Mail className="text-muted-foreground absolute left-3 top-3 size-4" />
              <Input
                id="invite-email"
                type="email"
                placeholder="staff@sghs.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="pl-9"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-role">Role</Label>
            <Select value={roleId} onValueChange={setRoleId} required>
              <SelectTrigger
                id="invite-role"
                disabled={isLoading || activeRoles.length === 0}
              >
                <SelectValue
                  placeholder={isLoading ? "Loading roles..." : "Select a role"}
                />
              </SelectTrigger>
              <SelectContent>
                {activeRoles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
                {!isLoading && activeRoles.length === 0 && (
                  <SelectItem value="no-roles" disabled>
                    No active roles
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={inviteStaff.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!email || !roleId || inviteStaff.isPending}>
              {inviteStaff.isPending ? "Sending..." : "Send invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
