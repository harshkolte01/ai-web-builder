"use client";

import * as React from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface HintProps {
  children: React.ReactNode;
  hint: string;
  side?: "top" | "right" | "bottom" | "left";
  sideOffset?: number;
  className?: string;
}

export const Hint = ({ 
  children, 
  hint, 
  side = "top", 
  sideOffset = 4,
  className 
}: HintProps) => {
  return (
    <Tooltip>
      <TooltipTrigger asChild className={className}>
        {children}
      </TooltipTrigger>
      <TooltipContent side={side} sideOffset={sideOffset}>
        <p className="text-xs font-medium">{hint}</p>
      </TooltipContent>
    </Tooltip>
  );
};