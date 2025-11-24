import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FileEdit, Globe, Code, ArrowRight } from "lucide-react";

const contentTypes = [
  {
    id: "frontend",
    title: "Client Frontend",
    description: "Manage content for the client-facing application.",
    icon: Globe,
    href: "/platform/management/content/frontend",
  },
  {
    id: "backend",
    title: "Admin Backend",
    description: "Manage content for the admin panel and staff portal.",
    icon: Code,
    href: "/platform/management/content/backend",
  },
  {
    id: "website",
    title: "Marketing Website",
    description: "Manage content for the public marketing website and landing page.",
    icon: FileEdit,
    href: "/platform/management/content/website",
  },
];

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4 pb-8">
        <div className="space-y-2 mb-16">
          <h1 className="text-2xl font-bold tracking-tight">Content Management</h1>
          <p className="text-muted-foreground">
            Manage text content, labels, and messages for all applications.
          </p>
        </div>
        <div className="mt-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {contentTypes.map((type) => {
              const Icon = type.icon;
              return (
                <Card key={type.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <CardTitle className="text-lg">{type.title}</CardTitle>
                    </div>
                    <CardDescription>{type.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link href={type.href}>
                      <Button className="w-full" variant="outline">
                        Manage Content
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

