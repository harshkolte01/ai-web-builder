import { memo } from "react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FragmentPreview } from "./fragment-preview";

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

export const MessageCard = memo(({ message }: MessageCardProps) => {
  const isUser = message.role === "USER";

  // AI Message - Simple, no block styling
  if (!isUser) {
    return (
      <div className="mb-4 sm:mb-6">
        <div className="flex items-start gap-2 sm:gap-3 max-w-[95%] sm:max-w-[90%] md:max-w-[85%]">
          <Avatar className="h-6 w-6 sm:h-7 sm:w-7 flex-shrink-0 mt-1">
            <AvatarImage src="/ai-avatar.svg" />
            <AvatarFallback className="text-xs">AI</AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="text-sm sm:text-base whitespace-pre-wrap break-words leading-relaxed text-foreground">
              {message.content}
            </div>

            {/* Fragment Preview - Only show for ASSISTANT messages with fragments */}
            {message.fragment && (
              <div className="mt-3 sm:mt-4">
                <FragmentPreview fragment={message.fragment} compact={true} />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // User Message - Simple responsive block
  return (
    <div className="mb-4 sm:mb-6 flex justify-end">
      <div className="max-w-[85%] sm:max-w-[75%] md:max-w-[65%]">
        <Card className="p-2.5 sm:p-3 bg-primary/5 border-primary/20">
          <div className="text-sm sm:text-base whitespace-pre-wrap break-words leading-relaxed">
            {message.content}
          </div>
        </Card>
      </div>
    </div>
  );
});

MessageCard.displayName = "MessageCard";