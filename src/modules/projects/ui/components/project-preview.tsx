"use client";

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

  // Find the latest message with a fragment (assistant response with generated content)
  const latestFragment = messages.data
    ?.filter(msg => msg.role === "ASSISTANT" && msg.fragment)
    ?.reverse()[0]?.fragment;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-shrink-0 p-4 border-b bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Live Preview</h2>
      </div>
      
      <div className="flex-1 overflow-hidden">
        {latestFragment ? (
          <FragmentPreview fragment={latestFragment} compact={false} />
        ) : (
          <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
            <div className="text-center p-8">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                <svg className="w-8 h-8 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">Website preview will appear here</p>
              <p className="text-gray-400 dark:text-gray-500 text-xs">Send a message to start building your website</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};