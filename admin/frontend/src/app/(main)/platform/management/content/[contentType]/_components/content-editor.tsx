"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Save, RefreshCw, ChevronRight, ChevronDown, Search, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ContentEditorProps {
  contentType: string;
  initialContent?: ContentNode;
}

interface ContentNode {
  [key: string]: string | ContentNode;
}

export function ContentEditor({ contentType, initialContent }: ContentEditorProps) {
  const [content, setContent] = useState<ContentNode>(initialContent || {});
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [locale, setLocale] = useState("en");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // Load content when locale changes (skip initial load if we have initialContent for "en")
  useEffect(() => {
    // If we have initialContent and locale is "en", we already have the data
    // Only load if locale is not "en" or if we don't have initialContent
    if (locale !== "en" || !initialContent) {
      loadContent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentType, locale]);

  const loadContent = async () => {
    try {
      setIsLoading(true);
      // Use absolute path since we're in a client component
      const basePath = typeof window !== "undefined" ? window.location.origin : "";
      const response = await fetch(`${basePath}/api/content/${contentType}?locale=${locale}`);
      const data = await response.json();
      
      if (data.success) {
        setContent(data.content || {});
        // Start with all keys collapsed
        setExpandedKeys(new Set());
      } else {
        toast.error("Failed to load content");
      }
    } catch (error) {
      console.error("Error loading content:", error);
      toast.error("Failed to load content");
    } finally {
      setIsLoading(false);
    }
  };

  const saveContent = async () => {
    try {
      setIsSaving(true);
      // Use absolute path since we're in a client component
      const basePath = typeof window !== "undefined" ? window.location.origin : "";
      const response = await fetch(`${basePath}/api/content/${contentType}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          locale,
          content,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        toast.success("Content saved successfully! Don't forget to commit and push to Git.");
      } else {
        toast.error(data.error || "Failed to save content");
      }
    } catch (error) {
      console.error("Error saving content:", error);
      toast.error("Failed to save content");
    } finally {
      setIsSaving(false);
    }
  };

  const getAllKeys = (obj: ContentNode, prefix = ""): string[] => {
    const keys: string[] = [];
    for (const key in obj) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (typeof obj[key] === "object" && obj[key] !== null) {
        keys.push(fullKey);
        keys.push(...getAllKeys(obj[key] as ContentNode, fullKey));
      } else {
        keys.push(fullKey);
      }
    }
    return keys;
  };

  const getValue = (obj: ContentNode, path: string): string => {
    const keys = path.split(".");
    let current: any = obj;
    for (const key of keys) {
      if (current && typeof current === "object" && key in current) {
        current = current[key];
      } else {
        return "";
      }
    }
    return typeof current === "string" ? current : "";
  };

  const setValue = (obj: ContentNode, path: string, value: string): ContentNode => {
    const keys = path.split(".");
    const newObj = JSON.parse(JSON.stringify(obj)); // Deep clone
    
    let current: any = newObj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!(keys[i] in current) || typeof current[keys[i]] !== "object") {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
    
    return newObj;
  };

  const deleteKey = (obj: ContentNode, path: string): ContentNode => {
    const keys = path.split(".");
    const newObj = JSON.parse(JSON.stringify(obj)); // Deep clone
    
    let current: any = newObj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!(keys[i] in current)) {
        return newObj; // Key doesn't exist
      }
      current = current[keys[i]];
    }
    delete current[keys[keys.length - 1]];
    
    return newObj;
  };

  const handleEdit = (key: string) => {
    setEditingKey(key);
    setEditValue(getValue(content, key));
  };

  const handleSaveEdit = () => {
    if (editingKey) {
      setContent(setValue(content, editingKey, editValue));
      setEditingKey(null);
      setEditValue("");
      toast.success("Value updated");
    }
  };

  const handleDelete = (key: string) => {
    if (confirm(`Are you sure you want to delete "${key}"?`)) {
      setContent(deleteKey(content, key));
      toast.success("Key deleted");
    }
  };

  const renderContent = (obj: ContentNode, prefix = "", level = 0): JSX.Element[] => {
    const elements: JSX.Element[] = [];
    const filteredKeys = Object.keys(obj).filter((key) => {
      if (!searchQuery) return true;
      const fullKey = prefix ? `${prefix}.${key}` : key;
      return fullKey.toLowerCase().includes(searchQuery.toLowerCase()) ||
             (typeof obj[key] === "string" && (obj[key] as string).toLowerCase().includes(searchQuery.toLowerCase()));
    });

    for (const key of filteredKeys) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      const value = obj[key];
      const isExpanded = expandedKeys.has(fullKey);
      const isString = typeof value === "string";

      if (isString) {
        elements.push(
          <div
            key={fullKey}
            className={cn(
              "flex items-center gap-4 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors",
              level > 0 && "ml-6"
            )}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <code className="text-xs font-mono text-muted-foreground">{fullKey}</code>
              </div>
              {editingKey === fullKey ? (
                <div className="flex gap-2">
                  <Textarea
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="flex-1"
                    rows={2}
                  />
                  <Button size="sm" onClick={handleSaveEdit}>Save</Button>
                  <Button size="sm" variant="outline" onClick={() => {
                    setEditingKey(null);
                    setEditValue("");
                  }}>Cancel</Button>
                </div>
              ) : (
                <p className="text-sm">{value}</p>
              )}
            </div>
            {editingKey !== fullKey && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleEdit(fullKey)}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(fullKey)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            )}
          </div>
        );
      } else {
        elements.push(
          <div key={fullKey} className={cn("space-y-2", level > 0 && "ml-6")}>
            <button
              onClick={() => {
                const newExpanded = new Set(expandedKeys);
                if (isExpanded) {
                  newExpanded.delete(fullKey);
                } else {
                  newExpanded.add(fullKey);
                }
                setExpandedKeys(newExpanded);
              }}
              className="flex items-center gap-2 p-2 rounded-lg border bg-card hover:bg-accent/50 transition-colors w-full text-left"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
              <code className="text-sm font-mono font-semibold">{key}</code>
              <Badge variant="secondary" className="ml-auto">
                {Object.keys(value as ContentNode).length} keys
              </Badge>
            </button>
            {isExpanded && (
              <div className="space-y-2 mt-2">
                {renderContent(value as ContentNode, fullKey, level + 1)}
              </div>
            )}
          </div>
        );
      }
    }

    return elements;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading content...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Content Editor</CardTitle>
            <CardDescription>
              Edit text content for {contentType}. Changes are saved to JSON files.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              className="px-3 py-2 border rounded-md text-sm"
            >
              <option value="en">English (en)</option>
              <option value="ak">Akan (ak)</option>
              <option value="tw">Twi (tw)</option>
            </select>
            <Button onClick={loadContent} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Reload
            </Button>
            <Button onClick={saveContent} disabled={isSaving}>
              {isSaving ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search keys or values..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <Separator />
        <div className="space-y-2 max-h-[600px] overflow-y-auto">
          {Object.keys(content).length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No content found. Start by adding content keys.</p>
            </div>
          ) : (
            renderContent(content)
          )}
        </div>
      </CardContent>
    </Card>
  );
}

