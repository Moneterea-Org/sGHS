"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

export function NotFoundButton() {
  return (
    <Link replace href="/dashboard/default">
      <Button variant="outline">Go back home</Button>
    </Link>
  );
}

