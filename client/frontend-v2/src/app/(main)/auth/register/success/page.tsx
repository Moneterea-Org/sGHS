import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function RegisterSuccessPage() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
          <div className="bg-green-500/10 rounded-full p-4">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
          </div>
          <CardTitle className="text-2xl">Registration Successful!</CardTitle>
          <CardDescription>
            Your account has been created successfully. Please check your email to verify your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">What happens next?</h3>
            <ul className="space-y-1.5 text-muted-foreground list-disc list-inside text-left">
              <li>Check your email inbox for a verification link</li>
              <li>Click the verification link to activate your account</li>
              <li>Once verified, you can log in and start using the platform</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 pt-6">
          <Button asChild className="w-full">
            <Link href="/auth/login">Go to Login</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/auth/register">Create Another Account</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

