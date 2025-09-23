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
}

export const MessageForm = ({ projectId }: MessageFormProps) => {
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const sendMessage = useMutation(trpc.messages.create.mutationOptions({
    onSuccess: () => {
      setMessage("");
      setIsLoading(false);
      // Invalidate and refetch messages
      queryClient.invalidateQueries({
        queryKey: ["messages", "getMany", { projectId }]
      });
      toast.success("Message sent successfully");
    },
    onError: (error: any) => {
      setIsLoading(false);
      toast.error(error.message || "Failed to send message");
    },
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim()) return;
    
    setIsLoading(true);
    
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
          disabled={isLoading}
        />
        
        <div className="flex justify-between items-center gap-2 flex-wrap sm:flex-nowrap">
          <p className="text-xs text-muted-foreground order-2 sm:order-1">
            Press Enter to send, Shift+Enter for new line
          </p>
          
          <Button
            type="submit"
            disabled={!message.trim() || isLoading}
            size="sm"
            className="gap-2 order-1 sm:order-2 flex-shrink-0"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send
          </Button>
        </div>
      </form>
    </Card>
  );
};