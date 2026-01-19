import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Pause, RotateCcw, Timer, Bell, Volume2, VolumeX, Cloud, Waves, TreeDeciduous } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogMindfulnessSession, AmbientSound } from "@/hooks/useMindfulnessSessions";
import { toast } from "sonner";

const DURATION_OPTIONS = [
  { label: "1 min", seconds: 60 },
  { label: "3 min", seconds: 180 },
  { label: "5 min", seconds: 300 },
  { label: "10 min", seconds: 600 },
  { label: "15 min", seconds: 900 },
  { label: "20 min", seconds: 1200 },
];

const AMBIENT_SOUNDS = [
  { value: "none", label: "No Sound", icon: VolumeX },
  { value: "rain", label: "Rain", icon: Cloud },
  { value: "ocean", label: "Ocean Waves", icon: Waves },
  { value: "forest", label: "Forest", icon: TreeDeciduous },
] as const;

// Ambient sound URLs (using free ambient sound loops)
const AMBIENT_AUDIO_URLS: Record<string, string> = {
  rain: "https://assets.mixkit.co/active_storage/sfx/212/212-preview.mp3",
  ocean: "https://assets.mixkit.co/active_storage/sfx/2432/2432-preview.mp3",
  forest: "https://assets.mixkit.co/active_storage/sfx/2503/2503-preview.mp3",
};

export function MeditationTimer() {
  const [selectedDuration, setSelectedDuration] = useState(300);
  const [timeLeft, setTimeLeft] = useState(300);
  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [ambientSound, setAmbientSound] = useState<string>("none");
  const [ambientVolume, setAmbientVolume] = useState(0.5);
  const bellRef = useRef<HTMLAudioElement | null>(null);
  const ambientRef = useRef<HTMLAudioElement | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const logSession = useLogMindfulnessSession();

  // Handle ambient audio
  useEffect(() => {
    if (ambientRef.current) {
      if (isRunning && ambientSound !== "none") {
        ambientRef.current.src = AMBIENT_AUDIO_URLS[ambientSound];
        ambientRef.current.volume = ambientVolume;
        ambientRef.current.loop = true;
        ambientRef.current.play().catch(() => {
          // Audio may not play without user interaction
        });
      } else {
        ambientRef.current.pause();
        ambientRef.current.currentTime = 0;
      }
    }
  }, [isRunning, ambientSound, ambientVolume]);

  // Timer logic
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setIsComplete(true);
          // Stop ambient sound
          if (ambientRef.current) {
            ambientRef.current.pause();
            ambientRef.current.currentTime = 0;
          }
          // Play completion chime
          try {
            bellRef.current?.play();
          } catch (e) {
            // Audio may not play without user interaction
          }
          // Log the completed session
          const actualDuration = startTimeRef.current 
            ? Math.floor((Date.now() - startTimeRef.current) / 1000)
            : selectedDuration;
          
          logSession.mutate({
            sessionType: 'meditation',
            durationSeconds: actualDuration,
            ambientSound: ambientSound === "none" ? null : ambientSound as AmbientSound,
          }, {
            onSuccess: () => {
              toast.success("Session logged! Great job meditating.");
            }
          });
          
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, selectedDuration, ambientSound, logSession]);

  const handleStart = () => {
    if (isComplete) {
      reset();
    } else {
      if (!isRunning) {
        startTimeRef.current = Date.now();
      }
      setIsRunning(!isRunning);
    }
  };

  const reset = () => {
    setIsRunning(false);
    setTimeLeft(selectedDuration);
    setIsComplete(false);
    startTimeRef.current = null;
    if (ambientRef.current) {
      ambientRef.current.pause();
      ambientRef.current.currentTime = 0;
    }
  };

  const changeDuration = (seconds: number) => {
    if (!isRunning) {
      setSelectedDuration(seconds);
      setTimeLeft(seconds);
      setIsComplete(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = ((selectedDuration - timeLeft) / selectedDuration) * 100;

  const SelectedSoundIcon = AMBIENT_SOUNDS.find(s => s.value === ambientSound)?.icon || VolumeX;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Timer className="w-5 h-5 text-purple-500" />
          Meditation Timer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Duration Selection */}
        <div className="flex flex-wrap gap-2">
          {DURATION_OPTIONS.map((opt) => (
            <Badge
              key={opt.seconds}
              variant={selectedDuration === opt.seconds ? "default" : "outline"}
              className={cn("cursor-pointer", isRunning && "opacity-50 cursor-not-allowed")}
              onClick={() => changeDuration(opt.seconds)}
            >
              {opt.label}
            </Badge>
          ))}
        </div>

        {/* Ambient Sound Selection */}
        <div className="flex items-center gap-3">
          <SelectedSoundIcon className="w-4 h-4 text-muted-foreground" />
          <Select value={ambientSound} onValueChange={setAmbientSound} disabled={isRunning}>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Select ambient sound" />
            </SelectTrigger>
            <SelectContent>
              {AMBIENT_SOUNDS.map((sound) => (
                <SelectItem key={sound.value} value={sound.value}>
                  <div className="flex items-center gap-2">
                    <sound.icon className="w-4 h-4" />
                    {sound.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {ambientSound !== "none" && (
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-muted-foreground" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={ambientVolume}
                onChange={(e) => setAmbientVolume(parseFloat(e.target.value))}
                className="w-20 h-2 accent-primary"
              />
            </div>
          )}
        </div>

        {/* Timer Display */}
        <div className="flex flex-col items-center py-6">
          <div className="relative w-40 h-40">
            {/* Progress ring */}
            <svg className="w-40 h-40 -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-muted/30"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 70}
                strokeDashoffset={2 * Math.PI * 70 * (1 - progress / 100)}
                strokeLinecap="round"
                className={cn(
                  "transition-all duration-1000",
                  isComplete ? "text-green-500" : "text-purple-500"
                )}
              />
            </svg>
            {/* Center content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {isComplete ? (
                <>
                  <Bell className="w-8 h-8 text-green-500 mb-1" />
                  <span className="text-sm font-medium text-green-600">Complete!</span>
                </>
              ) : (
                <>
                  <span className="text-3xl font-bold">{formatTime(timeLeft)}</span>
                  <span className="text-xs text-muted-foreground mt-1">
                    {isRunning ? "Meditating..." : "Ready"}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tips */}
        <div className="bg-muted/50 rounded-lg p-3">
          <p className="text-xs text-muted-foreground text-center">
            Find a comfortable position, close your eyes, and focus on your breath.
          </p>
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-3">
          <Button
            variant={isRunning ? "outline" : "default"}
            onClick={handleStart}
            disabled={logSession.isPending}
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4 mr-2" /> Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" /> {isComplete ? "Restart" : "Start"}
              </>
            )}
          </Button>
          {(isRunning || timeLeft !== selectedDuration) && (
            <Button variant="ghost" onClick={reset}>
              <RotateCcw className="w-4 h-4 mr-2" /> Reset
            </Button>
          )}
        </div>

        {/* Hidden audio elements */}
        <audio ref={bellRef} preload="none">
          <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleY1ZBoCHq3xPwKC2gpN0aHFwZlE4Lzc4PEVPVltaWVhaWVRPSkQ8" type="audio/wav" />
        </audio>
        <audio ref={ambientRef} preload="none" loop />
      </CardContent>
    </Card>
  );
}
