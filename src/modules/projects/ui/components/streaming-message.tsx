"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useRealtimeRunWithStreams } from "@trigger.dev/react-hooks";
import { useEffect, useState } from "react";

interface StreamingMessageProps {
  runId: string;
  onComplete?: (content: string) => void;
  className?: string;
}

export const StreamingMessage = ({ runId, onComplete, className }: StreamingMessageProps) => {
  const [accumulatedText, setAccumulatedText] = useState("");
  const [isComplete, setIsComplete] = useState(false);

  // Get the public access token from environment
  const publicAccessToken = process.env.NEXT_PUBLIC_TRIGGER_PUBLIC_TOKEN;

  const { run, streams } = useRealtimeRunWithStreams(runId, {
    accessToken: publicAccessToken,
    enabled: !!publicAccessToken, // Only enable if token is available
  });

  // Handle streaming text accumulation
  useEffect(() => {
    if (streams["ai-response"]) {
      const fullText = streams["ai-response"].join("");
      setAccumulatedText(fullText);
    }
  }, [streams]);

  // Handle run completion
  useEffect(() => {
    if (run?.status === "COMPLETED" && !isComplete) {
      setIsComplete(true);
      if (onComplete && accumulatedText) {
        onComplete(accumulatedText);
      }
    }
  }, [run?.status, isComplete, onComplete, accumulatedText]);

  // If no token available, fallback to thinking animation
  if (!publicAccessToken) {
    return (
      <div className={`mb-4 sm:mb-6 px-2 sm:px-4 ${className}`}>
        <div className="flex items-center gap-2 sm:gap-3 w-full">
          <Avatar className="h-6 w-6 sm:h-7 sm:w-7 flex-shrink-0">
            <AvatarImage src="/ai-avatar.svg" />
            <AvatarFallback className="text-xs font-medium">AI</AvatarFallback>
          </Avatar>
          <div className="flex items-center gap-1 flex-1 min-w-0">
            <span className="text-sm sm:text-base text-muted-foreground font-medium">
              AI is working...
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`mb-4 sm:mb-6 ${className}`}>
      <div className="flex items-start gap-2 sm:gap-3 max-w-[95%] sm:max-w-[90%] md:max-w-[85%]">
        <Avatar className="h-6 w-6 sm:h-7 sm:w-7 flex-shrink-0 mt-1">
          <AvatarImage src="/ai-avatar.svg" />
          <AvatarFallback className="text-xs">AI</AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          {accumulatedText ? (
            <div className="text-sm sm:text-base whitespace-pre-wrap break-words leading-relaxed text-foreground bg-muted/30 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">AI Response</span>
              </div>
              <div>{accumulatedText}</div>
              {!isComplete && <span className="inline-block w-2 h-4 bg-primary/60 animate-pulse ml-1" />}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                <span className="text-xs font-medium uppercase tracking-wide">Status</span>
              </div>
              <div>AI is analyzing your request...</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
