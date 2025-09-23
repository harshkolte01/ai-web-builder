import { Fragment } from "react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Eye, Code } from "lucide-react";
import { FragmentPreview } from "./fragment-preview";

// Consistent date formatting function
const formatDate = (date: Date | string) => {
  try {
    const d = new Date(date);
    // Check if date is valid
    if (isNaN(d.getTime())) {
      return 'Invalid date';
    }
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    return 'Invalid date';
  }
};

interface MessageCardProps {
  message: {
    id: string;
    content: string;
    role: "USER" | "ASSISTANT";
    type: "RESULT" | "ERROR";
    createdAt: Date | string;
    updatedAt: Date | string;
    projectID: string;
    fragment?: {
      id: string;
      sandboxUrl: string;
      title: string;
      files: any;
      createdAt: Date | string;
      updatedAt: Date | string;
    } | null;
  };
}

export const MessageCard = ({ message }: MessageCardProps) => {
  const isUser = message.role === "USER";

  return (
    <Fragment>
      <Card className={`p-4 ${isUser ? "ml-8" : "mr-8"} overflow-hidden`}>
        <div className="flex items-start gap-3">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage 
              src={isUser ? undefined : "/ai-avatar.svg"} 
            />
            <AvatarFallback>
              {isUser ? "U" : "AI"}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 space-y-2 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-sm">
                {isUser ? "User" : "AI Assistant"}
              </span>
              <Badge variant={isUser ? "default" : "secondary"} className="text-xs">
                {message.role}
              </Badge>
              {message.type === "ERROR" && (
                <Badge variant="destructive" className="text-xs">
                  Error
                </Badge>
              )}
            </div>
            
            <div className="text-sm whitespace-pre-wrap break-words">
              {message.content}
            </div>

            {/* Fragment Info - Show for ASSISTANT messages with fragments */}
            {message.role === "ASSISTANT" && message.fragment && (
              <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 overflow-hidden">
                <div className="flex items-center justify-between mb-2 gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Code className="h-4 w-4 text-blue-600 flex-shrink-0" />
                    <span className="font-medium text-sm text-blue-800 truncate">
                      Generated: {message.fragment.title}
                    </span>
                    <Badge variant="secondary" className="text-xs flex-shrink-0">
                      Live
                    </Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs flex-shrink-0"
                    onClick={() => window.open(message.fragment!.sandboxUrl, '_blank')}
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Open Sandbox
                  </Button>
                </div>
                <div className="text-xs text-blue-700 font-mono bg-white px-2 py-1 rounded border break-all">
                  {message.fragment.sandboxUrl}
                </div>
              </div>
            )}

            {/* Fragment Preview - Only show for ASSISTANT messages with fragments */}
            {message.role === "ASSISTANT" && message.fragment && (
              <FragmentPreview fragment={message.fragment} compact={true} />
            )}
            
            <div className="text-xs text-muted-foreground">
              {formatDate(message.createdAt)}
            </div>
          </div>
        </div>
      </Card>
    </Fragment>
  );
};