import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SupportTabProps {
  supportTickets: Array<{
    id: string;
    subject: string;
    status: string;
    priority: string;
    createdAt: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    timestamp: string;
    read: boolean;
  }>;
}

export function SupportTab({ supportTickets, notifications }: SupportTabProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Support Tickets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {supportTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex items-center justify-between p-3 rounded-lg border"
              >
                <div>
                  <div className="text-sm font-medium">{ticket.subject}</div>
                  <div className="text-xs text-muted-foreground">
                    Created:{" "}
                    {new Date(ticket.createdAt).toLocaleDateString("en-US")}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    className={
                      ticket.status === "resolved"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : ticket.status === "pending"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }
                  >
                    {ticket.status}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {ticket.priority}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-3 rounded-lg border ${!notification.read ? "bg-blue-50 dark:bg-blue-950" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-medium">
                      {notification.title}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {notification.message}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {new Date(notification.timestamp).toLocaleString("en-US")}
                    </div>
                  </div>
                  {!notification.read && (
                    <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
