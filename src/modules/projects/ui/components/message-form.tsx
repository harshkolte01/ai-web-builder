"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles } from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface MessageFormProps {
  projectId: string;
  onGenerationStart?: () => void;
  onGenerationEnd?: () => void;
  onUserMessageCreated?: (messageId: string, taskHandle?: string) => void;
  isAiGenerating?: boolean;
}

interface Message {
  id: string;
  content: string;
  role: string;
  type: string;
  createdAt: Date;
  updatedAt: Date;
  projectID: string;
  fragment: unknown;
}

interface QueryData {
  data: Message[];
}

interface MutationContext {
  previousMessages?: unknown;
}

export const MessageForm = ({ projectId, onGenerationStart, onGenerationEnd, onUserMessageCreated, isAiGenerating = false }: MessageFormProps) => {
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const sendMessage = useMutation(trpc.messages.create.mutationOptions({
    onMutate: async (variables) => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({
        queryKey: ["messages", "getMany", { projectId }]
      });

      // Snapshot the previous value
      const previousMessages = queryClient.getQueryData(["messages", "getMany", { projectId }]);

      // Optimistically update to the new value
      queryClient.setQueryData(["messages", "getMany", { projectId }], (old: QueryData | undefined) => {
        if (!old) return old;
        
        const optimisticMessage = {
          id: `temp-${Date.now()}`, // Temporary ID
          content: variables.value,
          role: variables.role,
          type: variables.type,
          createdAt: new Date(),
          updatedAt: new Date(),
          projectID: variables.projectId,
          fragment: null
        };

        return {
          ...old,
          data: [...(old.data || []), optimisticMessage]
        };
      });

      // Return a context object with the snapshotted value
      return { previousMessages };
    },
    onSuccess: (data) => {
      setMessage("");
      // Reset loading state immediately after message is sent
      setIsLoading(false);
      
      // Update the optimistic message with the real one
      queryClient.setQueryData(["messages", "getMany", { projectId }], (old: QueryData | undefined) => {
        if (!old) return old;
        
        // Replace the temporary message with the real one
        const updatedData = old.data.map((msg: Message) =>
          msg.id.startsWith('temp-') && msg.content === data.content ? data : msg
        );

        return {
          ...old,
          data: updatedData
        };
      });
      
      // Notify parent component that user message was created with task handle
      onUserMessageCreated?.(data.id, (data as Message & { taskHandle?: string }).taskHandle);
      
      toast.success("Message sent successfully");
    },
    onError: (error: unknown, variables, context: MutationContext | undefined) => {
      setIsLoading(false);
      onGenerationEnd?.();
      
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousMessages) {
        queryClient.setQueryData(["messages", "getMany", { projectId }], context.previousMessages);
      }
      
      toast.error((error as Error)?.message || "Failed to send message");
    },
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim()) return;
    
    setIsLoading(true);
    onGenerationStart?.();
    
    try {
      await sendMessage.mutateAsync({
        value: message.trim(),
        projectId,
        role: "USER",
        type: "RESULT",
      });
    } catch {
      // Error handled in mutation
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="w-full animate-in fade-in-0 slide-in-from-bottom-4 duration-700">
      <div className="p-2 sm:p-4">
        {/* Main Message Input */}
        <div className="relative group">
          <form onSubmit={handleSubmit}>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask the AI assistant about your project modifications..."
              className="min-h-[120px] sm:min-h-[140px] text-base sm:text-lg resize-none border-2 border-border/50 focus:border-primary/70 transition-all duration-300 hover:border-primary/50 focus:shadow-lg focus:shadow-primary/10 bg-background/50 backdrop-blur-sm rounded-xl p-4 sm:p-6 pr-14 sm:pr-16"
              disabled={isLoading || isAiGenerating}
            />

            {/* Floating Action Button inside textarea */}
            <Button
              type="submit"
              disabled={!message.trim() || isLoading || isAiGenerating}
              size="sm"
              className="absolute bottom-3 sm:bottom-4 right-3 sm:right-4 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 transition-all duration-300 hover:scale-110 shadow-lg hover:shadow-xl group touch-manipulation"
            >
              {isLoading || isAiGenerating ? (
                <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
              ) : (
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 group-hover:rotate-12 transition-transform duration-300" />
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};