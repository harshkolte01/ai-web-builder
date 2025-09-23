"use client";

import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { MessageCard } from "@/modules/projects/ui/components/message-card";
import { MessageForm } from "@/modules/projects/ui/components/message-form";
import { MessageLoading } from "@/modules/projects/ui/components/message-loading";
import { useState, useEffect, useRef } from "react";

interface MessagesContainerProps {
  projectId: string;
}

export const MessagesContainer = ({ projectId }: MessagesContainerProps) => {
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [lastUserMessageId, setLastUserMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  
  const { data: messages } = useSuspenseQuery(
    trpc.messages.getMany.queryOptions({ projectId })
  );

  const { data: project } = useSuspenseQuery(
    trpc.projects.getOne.queryOptions({ id: projectId })
  );

  // Auto scroll to bottom when new messages arrive or AI is generating
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages.data?.length, isAiGenerating]);

  // Monitor for AI response completion
  useEffect(() => {
    if (isAiGenerating && lastUserMessageId && messages.data) {
      // Check if there's an AI response after the last user message
      const lastUserMessageIndex = messages.data.findIndex(msg => msg.id === lastUserMessageId);
      if (lastUserMessageIndex !== -1) {
        // Check if there's an AI message after this user message
        const hasAiResponse = messages.data.slice(lastUserMessageIndex + 1).some(msg => msg.role === 'ASSISTANT');
        if (hasAiResponse) {
          setIsAiGenerating(false);
          setLastUserMessageId(null);
        }
      }
    }
  }, [messages.data, isAiGenerating, lastUserMessageId]);

  // Polling effect to check for AI responses when generating
  useEffect(() => {
    let pollInterval: NodeJS.Timeout;
    
    if (isAiGenerating && lastUserMessageId) {
      pollInterval = setInterval(() => {
        // Refetch messages to check for AI response
        queryClient.invalidateQueries({
          queryKey: ["messages", "getMany", { projectId }]
        });
      }, 2000); // Poll every 2 seconds
    }

    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, [isAiGenerating, lastUserMessageId, projectId, queryClient]);

  const handleGenerationStart = () => {
    setIsAiGenerating(true);
    // We'll set the lastUserMessageId when the optimistic update happens
  };

  const handleGenerationEnd = () => {
    // Only end generation if we're not waiting for an AI response
    if (!lastUserMessageId) {
      setIsAiGenerating(false);
    }
  };

  const handleUserMessageCreated = (messageId: string) => {
    // Called when a user message is successfully created
    setLastUserMessageId(messageId);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Project Info Header */}
      <div className="flex-shrink-0 border-b p-4 bg-gray-50 dark:bg-gray-800">
        <div className="space-y-2">
          <h2 className="text-lg font-semibold truncate">
            {project?.name || "Untitled Project"}
          </h2>
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
            <span className="font-medium flex-shrink-0">Project ID:</span>
            <span className="font-mono bg-white dark:bg-gray-700 px-2 py-1 rounded border text-xs truncate min-w-0">
              {projectId}
            </span>
          </div>
        </div>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.data && messages.data.length > 0 ? (
          <>
            {messages.data.map((message: any) => (
              <MessageCard key={message.id} message={message} />
            ))}
            {isAiGenerating && <MessageLoading />}
          </>
        ) : (
          <div className="text-center text-gray-500 py-8">
            <p>No messages yet. Start a conversation!</p>
            {isAiGenerating && <MessageLoading className="mt-4" />}
          </div>
        )}
        {/* Invisible element to scroll to */}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Form */}
      <div className="flex-shrink-0 border-t p-4">
        <MessageForm
          projectId={projectId}
          onGenerationStart={handleGenerationStart}
          onGenerationEnd={handleGenerationEnd}
          onUserMessageCreated={handleUserMessageCreated}
          isAiGenerating={isAiGenerating}
        />
      </div>
    </div>
  );
};