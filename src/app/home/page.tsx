"use client";

import { useState } from "react";
import { FolderOpen } from "lucide-react";
import ProjectForm from "@/modules/home/ui/components/project-form";
import ProjectList from "@/modules/home/ui/components/project-list";
import { Inter } from "next/font/google";


const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"], // choose weights you need
});

export default function HomePage() {
  const [refreshProjects, setRefreshProjects] = useState(0);

  const handleProjectCreated = () => {
    // Trigger refresh of project list
    setRefreshProjects(prev => prev + 1);
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated Background Boxes */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="animate-float-1 absolute w-8 h-8 bg-gradient-to-br from-blue-200/30 to-purple-200/30 rounded-lg shadow-sm"></div>
        <div className="animate-float-2 absolute w-6 h-6 bg-gradient-to-br from-green-200/25 to-blue-200/25 rounded-md shadow-sm"></div>
        <div className="animate-float-3 absolute w-4 h-4 bg-gradient-to-br from-purple-200/20 to-pink-200/20 rounded shadow-sm"></div>
        <div className="animate-float-4 absolute w-10 h-10 bg-gradient-to-br from-orange-200/20 to-red-200/20 rounded-xl shadow-sm"></div>
        <div className="animate-float-5 absolute w-5 h-5 bg-gradient-to-br from-cyan-200/25 to-teal-200/25 rounded-lg shadow-sm"></div>
        <div className="animate-float-6 absolute w-7 h-7 bg-gradient-to-br from-indigo-200/30 to-purple-200/30 rounded-lg shadow-sm"></div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 max-w-6xl relative z-10">
        {/* Hero Section */}
        <div className="text-center space-y-8 mb-16 mt-30">
          <div className="space-y-4">
            <h1
  className={`${inter.className} text-3xl md:text-4xl font-bold text-foreground leading-tight`}
>
  Build Anything Instantly
</h1>

<p
  className={`${inter.className} text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed`}
>
  Just describe your vision. Our AI will create a complete, functional website in minutes.
</p>

          </div>
        </div>

        {/* Project Creation Form */}
        <div className="mb-16">
          <ProjectForm onProjectCreated={handleProjectCreated} />
        </div>

        

        {/* My Projects Section */}
        <div className="mb-16 mt-60">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <FolderOpen className="h-6 w-6 text-primary" />
              <h2 className={`${inter.className} text-3xl md:text-4xl font-bold text-foreground`}>
                My Projects
              </h2>
            </div>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Manage and explore all your AI-generated websites in one place
            </p>
          </div>
          <ProjectList maxItems={6} key={refreshProjects} />
        </div>

        {/* Footer */}
        <div className="text-center mt-20 text-sm text-muted-foreground">
          <p>Powered by advanced AI • Built with ❤️ for creators</p>
        </div>
      </div>

      {/* Animation Styles */}
      <style jsx>{`
        @keyframes float-1 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          25% { transform: translateY(-20px) translateX(15px) rotate(90deg); }
          50% { transform: translateY(-10px) translateX(30px) rotate(180deg); }
          75% { transform: translateY(10px) translateX(-15px) rotate(270deg); }
        }
        
        @keyframes float-2 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          33% { transform: translateY(-15px) translateX(-25px) rotate(120deg); }
          66% { transform: translateY(20px) translateX(10px) rotate(240deg); }
        }
        
        @keyframes float-3 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(-25px) translateX(20px) rotate(180deg); }
        }
        
        @keyframes float-4 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          20% { transform: translateY(-10px) translateX(-20px) rotate(72deg); }
          40% { transform: translateY(15px) translateX(-10px) rotate(144deg); }
          60% { transform: translateY(-5px) translateX(25px) rotate(216deg); }
          80% { transform: translateY(20px) translateX(5px) rotate(288deg); }
        }
        
        @keyframes float-5 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          25% { transform: translateY(15px) translateX(-15px) rotate(-90deg); }
          75% { transform: translateY(-20px) translateX(20px) rotate(-270deg); }
        }
        
        @keyframes float-6 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          33% { transform: translateY(-18px) translateX(18px) rotate(120deg); }
          66% { transform: translateY(12px) translateX(-22px) rotate(240deg); }
        }
        
        .animate-float-1 {
          animation: float-1 8s ease-in-out infinite;
          top: 15%;
          left: 10%;
        }
        
        .animate-float-2 {
          animation: float-2 6s ease-in-out infinite;
          top: 35%;
          right: 15%;
        }
        
        .animate-float-3 {
          animation: float-3 4s ease-in-out infinite;
          bottom: 40%;
          left: 20%;
        }
        
        .animate-float-4 {
          animation: float-4 10s ease-in-out infinite;
          top: 60%;
          right: 25%;
        }
        
        .animate-float-5 {
          animation: float-5 7s ease-in-out infinite;
          bottom: 20%;
          right: 10%;
        }
        
        .animate-float-6 {
          animation: float-6 5s ease-in-out infinite;
          top: 25%;
          left: 70%;
        }
      `}</style>
    </div>
  );
}