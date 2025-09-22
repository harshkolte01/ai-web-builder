"use client"

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTRPC } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

const Page = () => {
  const [request, setRequest] = useState('');
  const trpc = useTRPC();
  
  const invoke = useMutation(trpc.invoke.mutationOptions({
    onSuccess: (data) => {
      toast.success(`Code agent task started! Task ID: ${data.taskId}`);
      setRequest(''); // Clear input after successful submission
    },
    onError: (error) => {
      toast.error(`Failed to start task: ${error.message}`);
    }
  }));

  const handleSubmit = () => {
    if (!request.trim()) {
      toast.error('Please enter a development request');
      return;
    }
    invoke.mutate({ request: request.trim() });
  };

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">NextJS Code Agent</h1>
        <p className="text-gray-600">Enter your NextJS development request below and get expert assistance</p>
        
        <div className="space-y-2">
          <Input
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            placeholder="Enter your NextJS development request..."
            className="min-h-[100px]"
          />
          <Button
            disabled={invoke.isPending || !request.trim()}
            onClick={handleSubmit}
            className="w-full"
          >
            {invoke.isPending ? 'Starting Code Agent...' : 'Get Code Help'}
          </Button>
        </div>
      </div>
    </div>
  );
}
 
export default Page;
