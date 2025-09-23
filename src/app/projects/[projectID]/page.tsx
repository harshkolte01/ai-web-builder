"use client"

import { useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { useRouter } from 'next/navigation';

const ProjectPage = () => {
  const params = useParams();
  const router = useRouter();
  const projectID = params.projectID as string;

  const handleGoBack = () => {
    router.push('/');
  };

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Project Details</h1>
          <Button onClick={handleGoBack} variant="outline">
            Back to Home
          </Button>
        </div>
        
        <div className="bg-gray-50 p-6 rounded-lg border">
          <h2 className="text-xl font-semibold mb-2">Project ID:</h2>
          <p className="text-2xl font-mono bg-white p-3 rounded border">
            {projectID}
          </p>
        </div>
        
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <p className="text-blue-800">
            This is the project page for project ID: <strong>{projectID}</strong>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProjectPage;