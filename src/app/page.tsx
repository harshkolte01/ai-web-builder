"use client"

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTRPC } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

const Page = () => {
  const [value, setValue] = useState('');
  const trpc = useTRPC();
  
  const invoke = useMutation(trpc.invoke.mutationOptions({
    onSuccess: (data) => {
      toast.success(`Summarization task started! Task ID: ${data.taskId}`);
      setValue(''); // Clear input after successful submission
    },
    onError: (error) => {
      toast.error(`Failed to start task: ${error.message}`);
    }
  }));

  const handleSubmit = () => {
    if (!value.trim()) {
      toast.error('Please enter some content to summarize');
      return;
    }
    invoke.mutate({ value: value.trim() });
  };

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">AI Content Summarizer</h1>
        <p className="text-gray-600">Enter content below to get an AI-powered summary</p>
        
        <div className="space-y-2">
          <Input 
            value={value} 
            onChange={(e) => setValue(e.target.value)}
            placeholder="Enter content to summarize..."
            className="min-h-[100px]"
          />
          <Button 
            disabled={invoke.isPending || !value.trim()} 
            onClick={handleSubmit}
            className="w-full"
          >
            {invoke.isPending ? 'Starting Summarization...' : 'Summarize Content'}
          </Button>
        </div>
      </div>
    </div>
  );
}
 
export default Page;
