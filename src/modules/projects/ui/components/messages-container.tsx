"use client";

import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { MessageCard } from "@/modules/projects/ui/components/message-card";
import { EnhancedMessageForm } from "@/modules/projects/ui/components/enhanced-message-form";
import { MessageLoading } from "@/modules/projects/ui/components/message-loading";
import { StreamingMessage } from "@/modules/projects/ui/components/streaming-message";
import { useState, useEffect, useRef } from "react";

interface MessagesContainerProps {
  projectId: string;
}

interface Fragment {
  id: string;
  sandboxUrl: string;
  title: string;
  files: unknown;
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface Message {
  id: string;
  content: string;
  role: "USER" | "ASSISTANT";
  type: "RESULT" | "ERROR";
  createdAt: Date;
  updatedAt: Date;
  projectID: string;
  fragment?: Fragment | null;
}

interface QueryData {
  data: Message[];
}

export const MessagesContainer = ({ projectId }: MessagesContainerProps) => {
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [lastUserMessageId, setLastUserMessageId] = useState<string | null>(null);
  const [hasInitializedNewProject, setHasInitializedNewProject] = useState(false);
  const [streamingRunId, setStreamingRunId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  
  const { data: messages } = useSuspenseQuery(
    trpc.messages.getMany.queryOptions({ projectId })
  );

  // Check if this is a newly created project (no messages yet) and start AI generation
  useEffect(() => {
    if (!hasInitializedNewProject && messages.data) {
      // If there are no messages or only one USER message (the initial prompt), show AI thinking
      const hasOnlyUserMessage = messages.data.length === 1 && messages.data[0].role === 'USER';
      const hasNoMessages = messages.data.length === 0;
      
      if (hasOnlyUserMessage || hasNoMessages) {
        setIsAiGenerating(true);
        if (hasOnlyUserMessage) {
          setLastUserMessageId(messages.data[0].id);
        }
      }
      setHasInitializedNewProject(true);
    }
  }, [messages.data, hasInitializedNewProject]);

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
      const lastUserMessageIndex = messages.data.findIndex((msg: Message) => msg.id === lastUserMessageId);
      if (lastUserMessageIndex !== -1) {
        // Check if there's an AI message after this user message
        const hasAiResponse = messages.data.slice(lastUserMessageIndex + 1).some((msg: Message) => msg.role === 'ASSISTANT');
        if (hasAiResponse) {
          setIsAiGenerating(false);
          setLastUserMessageId(null);
        }
      }
    }
  }, [messages.data, isAiGenerating, lastUserMessageId]);

  // Optimized polling effect to check for AI responses when generating
  useEffect(() => {
    let pollInterval: NodeJS.Timeout;
    
    if (isAiGenerating && lastUserMessageId) {
      pollInterval = setInterval(async () => {
        // Use a more targeted approach - fetch fresh data and compare
        const currentData = queryClient.getQueryData(["messages", "getMany", { projectId }]) as QueryData | undefined;
        
        try {
          // Fetch fresh messages data
          const freshData = await queryClient.fetchQuery(
            trpc.messages.getMany.queryOptions({ projectId })
          );
          
          if (currentData && freshData) {
            // Check if there are new AI messages after the last user message
            const lastUserMessageIndex = currentData.data?.findIndex((msg: Message) => msg.id === lastUserMessageId) ?? -1;
            const freshLastUserMessageIndex = freshData.data?.findIndex((msg: Message) => msg.id === lastUserMessageId) ?? -1;
            
            if (lastUserMessageIndex !== -1 && freshLastUserMessageIndex !== -1) {
              const currentAiMessages = currentData.data?.slice(lastUserMessageIndex + 1).filter((msg: Message) => msg.role === 'ASSISTANT') ?? [];
              const freshAiMessages = freshData.data?.slice(freshLastUserMessageIndex + 1).filter((msg: Message) => msg.role === 'ASSISTANT') ?? [];
              
              // Only update if there are new AI messages
              if (freshAiMessages.length > currentAiMessages.length) {
                // Use setQueryData for a more controlled update instead of invalidateQueries
                queryClient.setQueryData(["messages", "getMany", { projectId }], freshData);
                
                // Stop generating state
                setIsAiGenerating(false);
                setLastUserMessageId(null);
              }
            }
          }
        } catch (error) {
          console.error('Error checking for AI responses:', error);
          // Fallback to invalidation if fetch fails
          queryClient.invalidateQueries({
            queryKey: ["messages", "getMany", { projectId }]
          });
        }
      }, 1500); // Reduced to 1.5 seconds for faster response
    }

    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, [isAiGenerating, lastUserMessageId, projectId, queryClient, trpc.messages.getMany]);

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

  const handleUserMessageCreated = (messageId: string, taskHandle?: string) => {
    // Called when a user message is successfully created
    setLastUserMessageId(messageId);
    if (taskHandle) {
      setStreamingRunId(taskHandle);
    }
  };

  const handleStreamingComplete = () => {
    // When streaming is complete, hide thinking animation and refresh messages
    setIsAiGenerating(false);
    setStreamingRunId(null);
    setLastUserMessageId(null);
    
    // Refresh messages to get the final AI response
    queryClient.invalidateQueries({
      queryKey: ["messages", "getMany", { projectId }]
    });
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-2 sm:space-y-4">
        {messages.data && messages.data.length > 0 ? (
          <>
            {messages.data.map((message: Message) => (
              <MessageCard key={message.id} message={message} />
            ))}
            {/* Show thinking animation only when no streaming is active */}
            {isAiGenerating && !streamingRunId && <MessageLoading />}
            {/* Show streaming message when available */}
            {streamingRunId && (
              <StreamingMessage
                runId={streamingRunId}
                onComplete={handleStreamingComplete}
              />
            )}
          </>
        ) : (
          <div className="text-center text-muted-foreground py-8 px-4">
            <div className="max-w-sm mx-auto space-y-2">
              <p className="text-sm sm:text-base font-medium">Ready to build something amazing?</p>
              <p className="text-xs sm:text-sm">Start a conversation with the AI to create your website!</p>
            </div>
            {/* Show thinking animation only when no streaming is active */}
            {isAiGenerating && !streamingRunId && <MessageLoading className="mt-4" />}
            {/* Show streaming message when available */}
            {streamingRunId && (
              <StreamingMessage
                runId={streamingRunId}
                onComplete={handleStreamingComplete}
              />
            )}
          </div>
        )}
        {/* Invisible element to scroll to */}
        <div ref={messagesEndRef} />
        {/* Extra spacing at bottom to ensure last message is visible */}
        <div className="h-4 sm:h-6" />
      </div>

      {/* Message Form - Fixed at bottom */}
      <div className="flex-shrink-0 pb-safe">
        <EnhancedMessageForm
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