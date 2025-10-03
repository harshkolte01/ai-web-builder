"use client";

import { useEffect, useState } from "react";
import { Sparkles, Code2, Palette, Zap, Rocket } from "lucide-react";

interface ProjectCreationLoadingProps {
  projectName?: string;
  onComplete?: () => void;
}

const loadingSteps = [
  { icon: Sparkles, text: "Creating Your Project", duration: 1000 },
  { icon: Code2, text: "Creating Your Project", duration: 1200 },
  { icon: Palette, text: "Setting Up Your Project", duration: 1500 },

];

export function ProjectCreationLoading({ projectName = "Your Project", onComplete }: ProjectCreationLoadingProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [dots, setDots] = useState("");

  // Animated dots
  useEffect(() => {
    const dotsTimer = setInterval(() => {
      setDots(prev => {
        if (prev === "") return ".";
        if (prev === ".") return "..";
        if (prev === "..") return "...";
        return "";
      });
    }, 500);

    return () => clearInterval(dotsTimer);
  }, []);

  // Progress animation
  useEffect(() => {
    const totalDuration = loadingSteps.reduce((sum, step) => sum + step.duration, 0);
    let elapsed = 0;

    const progressTimer = setInterval(() => {
      elapsed += 50;
      const newProgress = Math.min((elapsed / totalDuration) * 100, 100);
      setProgress(newProgress);

      // Update current step
      let stepDuration = 0;
      for (let i = 0; i < loadingSteps.length; i++) {
        stepDuration += loadingSteps[i].duration;
        if (elapsed < stepDuration) {
          setCurrentStep(i);
          break;
        }
      }

      if (newProgress >= 100) {
        clearInterval(progressTimer);
        setTimeout(() => onComplete?.(), 500);
      }
    }, 50);

    return () => clearInterval(progressTimer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="max-w-md w-full mx-4 text-center space-y-8">
        {/* Animated Logo/Icon */}
        <div className="relative">
          <div className="w-20 h-20 mx-auto mb-4 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary/60 rounded-full animate-pulse"></div>
            <div className="absolute inset-2 bg-background rounded-full flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-primary animate-spin" />
            </div>
            
            {/* Orbiting dots */}
            <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
              <div className="w-2 h-2 bg-primary rounded-full absolute -top-1 left-1/2 transform -translate-x-1/2"></div>
              <div className="w-2 h-2 bg-primary/60 rounded-full absolute top-1/2 -right-1 transform -translate-y-1/2"></div>
              <div className="w-2 h-2 bg-primary/40 rounded-full absolute -bottom-1 left-1/2 transform -translate-x-1/2"></div>
              <div className="w-2 h-2 bg-primary/80 rounded-full absolute top-1/2 -left-1 transform -translate-y-1/2"></div>
            </div>
          </div>
        </div>

        {/* Project Name */}
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-foreground">Creating &ldquo;{projectName}&rdquo;</h2>
          <p className="text-muted-foreground text-sm">Crafting your perfect website with AI</p>
        </div>

        {/* Current Step */}
        <div className="space-y-4">
          <div className="flex items-center justify-center space-x-3">
            {loadingSteps.map((step, index) => {
              const StepIcon = step.icon;
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;
              
              return (
                <div key={index} className="relative">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                    isActive ? 'bg-primary text-white scale-110 animate-pulse' :
                    isCompleted ? 'bg-primary/20 text-primary' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    <StepIcon className="w-4 h-4" />
                  </div>
                  {index < loadingSteps.length - 1 && (
                    <div className={`absolute top-5 left-10 w-8 h-0.5 transition-colors duration-500 ${
                      isCompleted ? 'bg-primary' : 'bg-muted'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Current Step Text */}
          <div className="min-h-[1.5rem]">
            <p className="text-foreground font-medium">
              {loadingSteps[currentStep]?.text}
              <span className="text-primary">{dots}</span>
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-100 ease-out rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">{Math.round(progress)}% complete</p>
        </div>

        {/* Floating Animation Elements */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="animate-float-slow absolute w-4 h-4 bg-primary/10 rounded-full" style={{ top: '20%', left: '10%', animationDuration: '4s' }} />
          <div className="animate-float-slow absolute w-3 h-3 bg-primary/15 rounded-full" style={{ top: '60%', right: '15%', animationDuration: '5s', animationDelay: '1s' }} />
          <div className="animate-float-slow absolute w-2 h-2 bg-primary/20 rounded-full" style={{ bottom: '30%', left: '20%', animationDuration: '6s', animationDelay: '2s' }} />
          <div className="animate-float-slow absolute w-5 h-5 bg-primary/8 rounded-full" style={{ top: '40%', right: '25%', animationDuration: '7s', animationDelay: '0.5s' }} />
        </div>
      </div>

      <style jsx>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) translateX(0px); opacity: 0.3; }
          25% { transform: translateY(-20px) translateX(10px); opacity: 0.6; }
          50% { transform: translateY(-10px) translateX(20px); opacity: 0.4; }
          75% { transform: translateY(15px) translateX(-5px); opacity: 0.7; }
        }
        
        .animate-float-slow {
          animation: float-slow ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}