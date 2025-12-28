"use client";

import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { QrCode, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useStaffLogin, useVerifyMfa } from "@/hooks/use-auth";
import { getContentByPath } from "@/lib/content";

// --- Zod Schemas ---
const LoginFormSchema = z.object({
  email: z.string().email({ 
    message: getContentByPath("auth.validation.emailRequired") 
  }),
  password: z
    .string()
    .min(6, { 
      message: getContentByPath("auth.validation.passwordMinLength") 
    }),
  remember: z.boolean().optional(),
});

const MfaFormSchema = z.object({
  mfaCode: z.string().length(6, { 
    message: getContentByPath("auth.validation.mfaCodeLength") 
  }),
});

// --- MFA Sub-Component ---
interface MfaVerificationFormProps {
  mfaForm: ReturnType<typeof useForm<z.infer<typeof MfaFormSchema>>>;
  onSubmit: (values: z.infer<typeof MfaFormSchema>) => void;
  email: string;
  isLoading: boolean;
  error: any;
  onBack: () => void;
}

function MfaVerificationForm({
  mfaForm,
  onSubmit,
  email,
  isLoading,
  error,
  onBack,
}: MfaVerificationFormProps) {
  const mfaTitle = getContentByPath("auth.mfa.title");
  const mfaDescriptionTemplate = getContentByPath("auth.mfa.description");
  const mfaDescription = mfaDescriptionTemplate.replace("{email}", email);
  const verificationFailedTitle = getContentByPath("auth.mfa.verificationFailed");
  const verificationFailedDescription = getContentByPath("auth.mfa.verificationFailedDescription");
  const verifyingText = getContentByPath("auth.mfa.verifying");
  const verifyButtonText = getContentByPath("ui.button.verify");
  const backButtonText = getContentByPath("ui.button.back");
  const mfaCodeLabel = getContentByPath("ui.label.mfaCode");
  const mfaCodePlaceholder = getContentByPath("ui.placeholder.mfaCode");

  return (
    <Form {...mfaForm}>
      <form onSubmit={mfaForm.handleSubmit(onSubmit)} className="space-y-6">
        <Alert>
          <QrCode className="h-4 w-4" />
          <AlertTitle>{mfaTitle}</AlertTitle>
          <AlertDescription>
            {mfaDescription}
          </AlertDescription>
        </Alert>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>{verificationFailedTitle}</AlertTitle>
            <AlertDescription>
              {error.message ?? verificationFailedDescription}
            </AlertDescription>
          </Alert>
        )}

        <FormField
          control={mfaForm.control}
          name="mfaCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{mfaCodeLabel}</FormLabel>
              <FormControl>
                <Input
                  id="mfaCode"
                  placeholder={mfaCodePlaceholder}
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex space-x-2">
          <Button className="flex-1" type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {verifyingText}
              </>
            ) : (
              verifyButtonText
            )}
          </Button>
          <Button variant="outline" onClick={onBack} disabled={isLoading}>
            {backButtonText}
          </Button>
        </div>
      </form>
    </Form>
  );
}

// --- Main Component ---
export default function LoginForm() {

  const [mfaState, setMfaState] = useState<{
    required: boolean;
    tempToken: string;
    email: string;
  }>({
    required: false,
    tempToken: "",
    email: "",
  });

  const loginForm = useForm<z.infer<typeof LoginFormSchema>>({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: { email: "", password: "", remember: false },
  });

  const mfaForm = useForm<z.infer<typeof MfaFormSchema>>({
    resolver: zodResolver(MfaFormSchema),
    defaultValues: { mfaCode: "" },
  });

  const login = useStaffLogin();
  const verifyMfa = useVerifyMfa();

  // --- Handlers ---
  const onLoginSubmit = async (values: z.infer<typeof LoginFormSchema>) => {
    try {
      const data = await login.mutateAsync({
        email: values.email,
        password: values.password,
      });

      console.log("Login response data:", data);
      
      // Note: HttpOnly cookies won't appear in document.cookie (this is expected)
      // The cookie is set by the browser automatically from Set-Cookie header
      console.log("Note: HttpOnly cookies are not accessible via document.cookie");
      console.log("Cookie should be set automatically by browser from Set-Cookie header");
      
      if (
        "status" in data &&
        data.status === "MFA_REQUIRED" &&
        data.tempToken
      ) {
        setMfaState({
          required: true,
          tempToken: data.tempToken,
          email: values.email,
        });
      } else {
        // Handle successful login
        toast.success(getContentByPath("auth.messages.loginSuccess"));
        
        // Verify cookie is working by calling /auth/me
        // This confirms the cookie was set and is being sent
        try {
          const verifyResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/auth/me`, {
            method: 'GET',
            credentials: 'include', // Important: include cookies
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          if (verifyResponse.ok) {
            const userData = await verifyResponse.json();
            console.log("✅ Cookie verified! User data:", userData);
            toast.success("Authentication verified");
          } else {
            console.error("❌ Cookie verification failed:", verifyResponse.status, verifyResponse.statusText);
            toast.error("Cookie verification failed - check console");
          }
        } catch (verifyError) {
          console.error("❌ Cookie verification error:", verifyError);
          toast.error("Cookie verification error - check console");
        }
        
        // Wait a moment then redirect
        setTimeout(() => {
          window.location.href = "/platform/dashboard";
        }, 500);
      }
    } catch (err) {
      console.error("Login error:", err);
    }
  };

  const onMfaSubmit = async (values: z.infer<typeof MfaFormSchema>) => {
    if (!mfaState.tempToken) return;
    verifyMfa.mutate({
      tempToken: mfaState.tempToken,
      mfaCode: values.mfaCode,
    });
  };

  // --- Render ---
  if (mfaState.required) {
    return (
      <MfaVerificationForm
        mfaForm={mfaForm}
        onSubmit={onMfaSubmit}
        email={mfaState.email}
        isLoading={verifyMfa.isPending}
        error={verifyMfa.error}
        onBack={() =>
          setMfaState({ required: false, tempToken: "", email: "" })
        }
      />
    );
  }

  return (
    <Form {...loginForm}>
      <form
        onSubmit={loginForm.handleSubmit(onLoginSubmit)}
        className="space-y-4"
      >
        <FormField
          control={loginForm.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.email")}</FormLabel>
              <FormControl>
                <Input
                  id="email"
                  type="email"
                  placeholder={getContentByPath("ui.placeholder.email")}
                  autoComplete="email"
                  disabled={login.isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={loginForm.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{getContentByPath("ui.label.password")}</FormLabel>
              <FormControl>
                <Input
                  id="password"
                  type="password"
                  placeholder={getContentByPath("ui.placeholder.password")}
                  autoComplete="current-password"
                  disabled={login.isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button className="w-full" type="submit" disabled={login.isPending}>
          {login.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Logging in...
            </>
          ) : (
            getContentByPath("ui.button.login")
          )}
        </Button>
      </form>
    </Form>
  );
}
