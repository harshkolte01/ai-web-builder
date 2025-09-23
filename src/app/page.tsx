"use client"

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const Page = () => {
  const [value, setValue] = useState('');
  const [projectName, setProjectName] = useState('');
  const trpc = useTRPC();
  const router = useRouter();

  const {data: projects} = useQuery(trpc.projects.getMany.queryOptions());
  const createProject = useMutation(trpc.projects.create.mutationOptions({
    onSuccess: (data) => {
      if ('taskHandle' in data && data.taskHandle) {
        toast.success('Project created and web creation started! Task ID: ' + data.taskHandle);
      } else {
        toast.success('Project created successfully!');
      }
      setValue(''); // Clear the input after successful submission
      setProjectName(''); // Clear project name input
      
      // Navigate to the project page - check for project.id in the returned data structure
      const projectId = data?.project?.id;
      if (projectId) {
        router.push(`/projects/${projectId}`);
      }
    },
    onError: (error) => {
      toast.error(`Failed to create project: ${error.message}`);
    }
  }));

  const handleSubmit = () => {
    if (!value.trim()) {
      toast.error('Please enter a message');
      return;
    }
    if (!projectName.trim()) {
      toast.error('Please enter a project name');
      return;
    }
    if (value.length > 10000) {
      toast.error('Message is too long. Maximum 10,000 characters allowed.');
      return;
    }
    createProject.mutate({
      name: projectName.trim(),
      message: value.trim(),
      role: "USER",
      type: "RESULT"
    });
  };

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">AI Website Builder</h1>
        <p className="text-gray-600">Create and manage your projects</p>
        
        <div className="space-y-2">
          <Input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Enter project name..."
            className="mb-2"
          />
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Enter your message..."
            className="min-h-[100px]"
          />
          <Button
            disabled={createProject.isPending || !value.trim() || !projectName.trim()}
            onClick={handleSubmit}
            className="w-full"
          >
            {createProject.isPending ? 'Creating Project & Starting Web Creation...' : 'Build Project'}
          </Button>
          
          {/* Display existing projects */}
          {projects && projects.length > 0 && (
            <div className="mt-6">
              <h2 className="text-xl font-semibold mb-4">Your Projects</h2>
              <div className="space-y-2">
                {projects.map((project: any) => (
                  <div key={project.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h3 className="font-medium">{project.name}</h3>
                      <p className="text-sm text-gray-600">ID: {project.id}</p>
                    </div>
                    <Button
                      onClick={() => router.push(`/projects/${project.id}`)}
                      variant="outline"
                      size="sm"
                    >
                      View Project
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
 
export default Page;