"use client";

import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { FragmentPreview } from "./fragment-preview";

interface ProjectPreviewProps {
  projectId: string;
}

export const ProjectPreview = ({ projectId }: ProjectPreviewProps) => {
  const trpc = useTRPC();
  
  const { data: messages } = useSuspenseQuery(
    trpc.messages.getMany.queryOptions({ projectId })
  );

  const { data: project } = useSuspenseQuery(
    trpc.projects.getOne.queryOptions({ id: projectId })
  );

  // Find the latest message with a fragment (assistant response with generated content)
  const latestFragment = messages.data
    ?.filter((msg: any) => msg.role === "ASSISTANT" && msg.fragment)
    ?.reverse()[0]?.fragment;

  const placeholderMessages = [
    "Website preview will appear here",
    "Generating your tailored layout",
    "Ready when you describe your website",
    "Upload images as a reference",
    "Chat with AI in the sidebar",
    "Deploy when you're ready"
  ];

  const [activeMessage, setActiveMessage] = useState(0);
  const [messageVisible, setMessageVisible] = useState(false);
  const [dotCount, setDotCount] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveMessage((prev) => (prev + 1) % placeholderMessages.length);
    }, 2800);

    return () => window.clearInterval(interval);
  }, [placeholderMessages.length]);

  useEffect(() => {
    setMessageVisible(false);
    const timeout = window.setTimeout(() => setMessageVisible(true), 80);
    return () => window.clearTimeout(timeout);
  }, [activeMessage]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setDotCount((prev) => (prev + 1) % 3);
    }, 450);

    return () => window.clearInterval(interval);
  }, []);

  const animatedDots = ".".repeat(dotCount + 1);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-hidden">
        {latestFragment ? (
          <FragmentPreview
            fragment={latestFragment}
            compact={false}
            projectName={(project as any)?.name || "Untitled Project"}
          />
        ) : (
          <div className="h-full flex items-center justify-center bg-muted/10 dark:bg-muted/20">
            <div className="text-center px-4 sm:px-6">
              <p
                key={placeholderMessages[activeMessage]}
                className={`text-sm sm:text-base font-semibold text-foreground tracking-tight transition-opacity duration-400 ${
                  messageVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                {placeholderMessages[activeMessage]}
              </p>
              <p
                className={`mt-2 text-xs sm:text-sm text-muted-foreground transition-opacity duration-400 ${
                  messageVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                Spinning up preview{animatedDots}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};