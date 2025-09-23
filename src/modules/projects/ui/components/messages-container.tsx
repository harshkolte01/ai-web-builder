"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { MessageCard } from "@/modules/projects/ui/components/message-card";
import { MessageForm } from "@/modules/projects/ui/components/message-form";

interface MessagesContainerProps {
  projectId: string;
}

export const MessagesContainer = ({ projectId }: MessagesContainerProps) => {
  const trpc = useTRPC();
  
  const { data: messages } = useSuspenseQuery(
    trpc.messages.getMany.queryOptions({ projectId })
  );

  const { data: project } = useSuspenseQuery(
    trpc.projects.getOne.queryOptions({ id: projectId })
  );

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Project Info Header */}
      <div className="flex-shrink-0 border-b p-4 bg-gray-50">
        <div className="space-y-2">
          <h2 className="text-lg font-semibold truncate">
            {project?.name || "Untitled Project"}
          </h2>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="font-medium flex-shrink-0">Project ID:</span>
            <span className="font-mono bg-white px-2 py-1 rounded border text-xs truncate min-w-0">
              {projectId}
            </span>
          </div>
        </div>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.data && messages.data.length > 0 ? (
          messages.data.map((message: any) => (
            <MessageCard key={message.id} message={message} />
          ))
        ) : (
          <div className="text-center text-gray-500 py-8">
            <p>No messages yet. Start a conversation!</p>
          </div>
        )}
      </div>

      {/* Message Form */}
      <div className="flex-shrink-0 border-t p-4">
        <MessageForm projectId={projectId} />
      </div>
    </div>
  );
};