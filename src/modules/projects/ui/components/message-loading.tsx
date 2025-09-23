import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Bot, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

interface MessageLoadingProps {
  className?: string;
}

const loadingMessages = [
  "Analyzing your request...",
  "Generating response...",
  "Crafting the perfect solution...",
  "Processing with AI magic...",
  "Almost ready...",
];

export const MessageLoading = ({ className }: MessageLoadingProps) => {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentMessageIndex((prev) => (prev + 1) % loadingMessages.length);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Card className={`p-4 bg-gradient-to-r from-blue-50/50 to-purple-50/50 dark:from-blue-900/20 dark:to-purple-900/20 border-blue-200/50 dark:border-blue-700/50 ${className}`}>
      <div className="flex gap-3">
        {/* AI Avatar */}
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarFallback className="bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-800 dark:to-purple-800 text-blue-600 dark:text-blue-400 text-xs">
            <Bot className="h-4 w-4" />
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          {/* AI Badge */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">AI Assistant</span>
            <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400">
              <Sparkles className="h-3 w-3 animate-pulse" />
              <span className="text-xs font-medium">Thinking</span>
            </div>
          </div>

          {/* Dynamic Loading Message */}
          <div className="mb-3">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-500 dark:text-blue-400" />
              <span className="text-sm text-gray-700 dark:text-gray-300 animate-pulse">
                {loadingMessages[currentMessageIndex]}
              </span>
            </div>
          </div>

          {/* Animated Loading Dots */}
          <div className="flex items-center gap-1 mb-3">
            <div className="flex gap-1">
              <div className="h-2 w-2 bg-blue-400 dark:bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="h-2 w-2 bg-purple-400 dark:bg-purple-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="h-2 w-2 bg-blue-400 dark:bg-blue-500 rounded-full animate-bounce"></div>
            </div>
          </div>
          
          {/* Simulated content loading bars */}
          <div className="space-y-2">
            <div className="h-2.5 bg-gradient-to-r from-blue-100 to-blue-200 dark:from-blue-800 dark:to-blue-700 rounded animate-pulse w-4/5"></div>
            <div className="h-2.5 bg-gradient-to-r from-purple-100 to-purple-200 dark:from-purple-800 dark:to-purple-700 rounded animate-pulse w-3/5"></div>
            <div className="h-2.5 bg-gradient-to-r from-blue-100 to-blue-200 dark:from-blue-800 dark:to-blue-700 rounded animate-pulse w-2/3"></div>
            <div className="h-2.5 bg-gradient-to-r from-purple-100 to-purple-200 dark:from-purple-800 dark:to-purple-700 rounded animate-pulse w-1/2"></div>
          </div>
        </div>
      </div>
    </Card>
  );
};