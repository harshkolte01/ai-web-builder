"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Send, Loader2 } from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface MessageFormProps {
  projectId: string;
  onGenerationStart?: () => void;
  onGenerationEnd?: () => void;
  onUserMessageCreated?: (messageId: string) => void;
  isAiGenerating?: boolean;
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
      queryClient.setQueryData(["messages", "getMany", { projectId }], (old: any) => {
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
      queryClient.setQueryData(["messages", "getMany", { projectId }], (old: any) => {
        if (!old) return old;
        
        // Replace the temporary message with the real one
        const updatedData = old.data.map((msg: any) =>
          msg.id.startsWith('temp-') && msg.content === data.content ? data : msg
        );

        return {
          ...old,
          data: updatedData
        };
      });
      
      // Notify parent component that user message was created
      onUserMessageCreated?.(data.id);
      
      toast.success("Message sent successfully");
    },
    onError: (error: any, variables, context) => {
      setIsLoading(false);
      onGenerationEnd?.();
      
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousMessages) {
        queryClient.setQueryData(["messages", "getMany", { projectId }], context.previousMessages);
      }
      
      toast.error(error.message || "Failed to send message");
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
    } catch (error) {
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
    <Card className="p-4 overflow-hidden">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask the AI assistant about your project modifications..."
          className="min-h-[80px] resize-none"
          disabled={isLoading || isAiGenerating}
        />
        
        <div className="flex justify-between items-center gap-2 flex-wrap sm:flex-nowrap">
          <p className="text-xs text-muted-foreground order-2 sm:order-1">
            Press Enter to send, Shift+Enter for new line
          </p>
          
          <Button
            type="submit"
            disabled={!message.trim() || isLoading || isAiGenerating}
            size="sm"
            className="gap-2 order-1 sm:order-2 flex-shrink-0"
          >
            {isLoading || isAiGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {isAiGenerating ? "Generating" : "Send"}
          </Button>
        </div>
      </form>
    </Card>
  );
};