"use client"

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

const Page = () => {
  const [value, setValue] = useState('');
  const trpc = useTRPC();

  const {data: messages} = useQuery(trpc.messages.getMany.queryOptions());
  const createMessage = useMutation(trpc.messages.create.mutationOptions({
    onSuccess: (data) => {
      if ('taskHandle' in data && data.taskHandle) {
        toast.success('Web creation started! Task ID: ' + data.taskHandle);
      } else {
        toast.success('Message created successfully!');
      }
      setValue(''); // Clear the input after successful submission
    },
    onError: (error) => {
      toast.error(`Failed to create message: ${error.message}`);
    }
  }));

  const handleSubmit = () => {
    if (!value.trim()) {
      toast.error('Please enter a message');
      return;
    }
    createMessage.mutate({ 
      value: value.trim(),
      role: "USER",
      type: "RESULT"
    });
  };

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">AI Website Builder</h1>
        <p className="text-gray-600">Create and manage your messages</p>
        
        <div className="space-y-2">
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Enter your message..."
            className="min-h-[100px]"
          />
          <Button
            disabled={createMessage.isPending || !value.trim()}
            onClick={handleSubmit}
            className="w-full"
          >
            {createMessage.isPending ? 'Starting Web Creation...' : 'Create Web'}
          </Button>
          {JSON.stringify(messages, null, 2)}
        </div>
      </div>
    </div>
  );
}
 
export default Page;