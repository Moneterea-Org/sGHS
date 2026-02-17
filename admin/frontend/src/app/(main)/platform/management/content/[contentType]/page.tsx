import { contentServerService } from "@/services/content.server";
import { ContentEditor } from "./_components/content-editor";

interface PageProps {
  params: Promise<{ contentType: string }>;
}

export default async function Page({ params }: PageProps) {
  const { contentType } = await params;

  // Validate contentType
  const validTypes = ["frontend", "backend", "website"];
  if (!validTypes.includes(contentType)) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold">Invalid Content Type</h1>
        <p className="text-muted-foreground mt-2">
          Content type must be one of: {validTypes.join(", ")}
        </p>
      </div>
    );
  }

  // Fetch initial content server-side on page load (default locale: "en")
  let initialContent = {};

  try {
    initialContent = await contentServerService.getContent(contentType, "en");
  } catch (error) {
    console.error("Failed to fetch content server-side:", error);
    // If server-side fetch fails, initialContent will be empty object
    // Client-side will handle retry
  }

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4 pb-8">
        <div className="space-y-2 mb-16">
          <h1 className="text-2xl font-bold tracking-tight">
            Content Management - {contentType.charAt(0).toUpperCase() + contentType.slice(1)}
          </h1>
          <p className="text-muted-foreground">
            Manage text content, labels, and messages for the {contentType} application.
          </p>
        </div>
        <div className="mt-8">
          <ContentEditor contentType={contentType} initialContent={initialContent} />
        </div>
      </div>
    </div>
  );
}

