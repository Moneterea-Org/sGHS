import Link from "next/link";

import { Command } from "lucide-react";

import LoginForm from "../_components/login-form";
import { GoogleButton } from "../_components/social-auth/google-button";
import { getContentByPath } from "@/lib/content";

export default function LoginV1() {
  const loginTitle = getContentByPath("pages.login.title");
  const loginSubtitle = getContentByPath("pages.login.subtitle");
  const loginHeading = getContentByPath("pages.login.heading");
  const loginDescription = getContentByPath("pages.login.description");

  return (
    <div className="flex h-dvh">
      <div className="bg-primary hidden lg:block lg:w-1/3">
        <div className="flex h-full flex-col items-center justify-center p-12 text-center">
          <div className="space-y-6">
            <Command className="text-primary-foreground mx-auto size-12" />
            <div className="space-y-2">
              <h1 className="text-primary-foreground text-5xl font-light">
                {loginTitle}
              </h1>
              <p className="text-primary-foreground/80 text-xl">
                {loginSubtitle}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-background flex w-full items-center justify-center p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-10 py-24 lg:py-32">
          <div className="space-y-4 text-center">
            <div className="font-medium tracking-tight">{loginHeading}</div>
            <div className="text-muted-foreground mx-auto max-w-xl">
              {loginDescription}
            </div>
          </div>
          <div className="space-y-4">
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  );
}
