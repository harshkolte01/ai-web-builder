import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useEffect, useState } from "react";

interface MessageLoadingProps {
  className?: string;
}

export const MessageLoading = ({ className }: MessageLoadingProps) => {
  const [seconds, setSeconds] = useState(0);
  const [dots, setDots] = useState("");

  // Timer for seconds counter
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Animated dots (cycling through . .. ...)
  useEffect(() => {
    const dotsTimer = setInterval(() => {
      setDots(prev => {
        if (prev === ".") return "..";
        if (prev === "..") return "...";
        if (prev === "...") return ".";
        return ".";
      });
    }, 600);

    return () => clearInterval(dotsTimer);
  }, []);

  return (
    <div className={`mb-3 sm:mb-4 px-2 sm:px-4 ${className}`}>
      <div className="flex items-center gap-2 sm:gap-3 w-full">
        <Avatar className="h-6 w-6 sm:h-7 sm:w-7 flex-shrink-0">
          <AvatarImage src="/ai-avatar.svg" />
          <AvatarFallback className="text-xs font-medium">AI</AvatarFallback>
        </Avatar>
        
        <div className="flex items-center gap-1 flex-1 min-w-0">
          <span className="text-sm sm:text-base text-muted-foreground font-medium">
            thinking
          </span>
          <span className="text-sm sm:text-base text-muted-foreground w-4 text-left font-medium">
            {dots}
          </span>
          <span className="text-xs sm:text-sm text-muted-foreground/60 font-normal ml-1">
            ({seconds}s)
          </span>
        </div>
      </div>
    </div>
  );
};