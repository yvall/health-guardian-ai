import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Trophy, Users, Target, Calendar, Star, ChevronRight, Medal } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useCommunityChallenge,
  useUserChallenges,
  useChallengeLeaderboard,
  useJoinChallenge,
  useLeaveChallenge,
  useChallengeTemplates,
} from "@/hooks/useCommunity";
import { format, differenceInDays } from "date-fns";

const CommunityHub = () => {
  const { t } = useTranslation();
  const { data: challenges, isLoading: challengesLoading } = useCommunityChallenge();
  const { data: userChallenges, isLoading: userChallengesLoading } = useUserChallenges();
  const { data: templates } = useChallengeTemplates();
  const joinChallenge = useJoinChallenge();
  const leaveChallenge = useLeaveChallenge();

  const [selectedChallenge, setSelectedChallenge] = useState<string | null>(null);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [displayName, setDisplayName] = useState("");

  const { data: leaderboard } = useChallengeLeaderboard(selectedChallenge);

  const activeChallenges = userChallenges?.filter(uc => !uc.completed_at) || [];
  const completedChallenges = userChallenges?.filter(uc => uc.completed_at) || [];

  const handleJoin = async () => {
    if (!selectedChallenge) return;
    await joinChallenge.mutateAsync({
      challengeId: selectedChallenge,
      displayName: displayName || undefined,
    });
    setShowJoinDialog(false);
    setDisplayName("");
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "mindfulness":
        return "🧘";
      case "journaling":
        return "📝";
      case "breathing":
        return "🌬️";
      case "goals":
        return "🎯";
      default:
        return "✨";
    }
  };

  const getDifficultyColor = (difficulty: string | null) => {
    switch (difficulty) {
      case "beginner":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "intermediate":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      case "advanced":
        return "bg-red-500/10 text-red-500 border-red-500/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  if (challengesLoading || userChallengesLoading) {
    return (
      <AppLayout>
        <PageHeader title="Community Hub" subtitle="Challenges & Leaderboards" showBack />
        <div className="px-4 py-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <PageHeader title="Community Hub" subtitle="Challenges & Leaderboards" showBack />

      <div className="px-4 py-6">
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active" className="gap-1">
              <Target className="w-4 h-4" />
              Active
            </TabsTrigger>
            <TabsTrigger value="discover" className="gap-1">
              <Star className="w-4 h-4" />
              Discover
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="gap-1">
              <Trophy className="w-4 h-4" />
              Ranks
            </TabsTrigger>
          </TabsList>

          {/* Active Challenges */}
          <TabsContent value="active" className="mt-4 space-y-4">
            {activeChallenges.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <Target className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No active challenges</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Join a challenge to get started!
                  </p>
                </CardContent>
              </Card>
            ) : (
              activeChallenges.map((uc) => (
                <Card key={uc.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          {getCategoryIcon(uc.challenge.category)}
                          {uc.challenge.title}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {uc.challenge.description}
                        </CardDescription>
                      </div>
                      {uc.challenge.badge_reward && (
                        <Badge variant="outline">{uc.challenge.badge_reward}</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Progress</span>
                        <span className="font-medium">
                          {uc.current_progress} / {uc.challenge.target_count} {uc.challenge.target_unit}
                        </span>
                      </div>
                      <Progress
                        value={(uc.current_progress / uc.challenge.target_count) * 100}
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {differenceInDays(new Date(uc.challenge.end_date), new Date())} days left
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => leaveChallenge.mutate(uc.challenge_id)}
                      >
                        Leave
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}

            {completedChallenges.length > 0 && (
              <div className="pt-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Medal className="w-4 h-4 text-primary" />
                  Completed Challenges
                </h3>
                {completedChallenges.map((uc) => (
                  <Card key={uc.id} className="mb-2">
                    <CardContent className="py-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span>{getCategoryIcon(uc.challenge.category)}</span>
                          <span className="font-medium">{uc.challenge.title}</span>
                        </div>
                        {uc.challenge.badge_reward && (
                          <Badge>{uc.challenge.badge_reward}</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Discover Challenges */}
          <TabsContent value="discover" className="mt-4 space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500" />
              Featured Templates
            </h3>
            {templates?.filter(t => t.is_featured).map((template) => (
              <Card key={template.id} className="cursor-pointer hover:bg-muted/50 transition-colors">
                <CardContent className="py-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span>{getCategoryIcon(template.category)}</span>
                        <span className="font-medium">{template.title}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {template.description}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className={getDifficultyColor(template.difficulty)}>
                          {template.difficulty || "All levels"}
                        </Badge>
                        <Badge variant="secondary">
                          {template.duration_type === "weekly" ? "Weekly" : "Monthly"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {template.target_count} {template.target_unit}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            ))}

            {challenges && challenges.length > 0 && (
              <>
                <h3 className="font-semibold flex items-center gap-2 pt-4">
                  <Users className="w-4 h-4" />
                  Active Community Challenges
                </h3>
                {challenges.map((challenge) => {
                  const isJoined = userChallenges?.some(
                    (uc) => uc.challenge_id === challenge.id
                  );
                  return (
                    <Card key={challenge.id}>
                      <CardContent className="py-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span>{getCategoryIcon(challenge.category)}</span>
                              <span className="font-medium">{challenge.title}</span>
                              {challenge.is_official && (
                                <Badge variant="default" className="text-xs">
                                  Official
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {challenge.description}
                            </p>
                            <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                              <Calendar className="w-3 h-3" />
                              <span>
                                {format(new Date(challenge.start_date), "MMM d")} -{" "}
                                {format(new Date(challenge.end_date), "MMM d")}
                              </span>
                              <span>•</span>
                              <span>
                                {challenge.target_count} {challenge.target_unit}
                              </span>
                            </div>
                          </div>
                          <Button
                            variant={isJoined ? "secondary" : "default"}
                            size="sm"
                            disabled={isJoined}
                            onClick={() => {
                              setSelectedChallenge(challenge.id);
                              setShowJoinDialog(true);
                            }}
                          >
                            {isJoined ? "Joined" : "Join"}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </>
            )}

            {(!challenges || challenges.length === 0) && (!templates || templates.length === 0) && (
              <Card>
                <CardContent className="py-8 text-center">
                  <Users className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No challenges available yet</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Check back soon for new challenges!
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Leaderboard */}
          <TabsContent value="leaderboard" className="mt-4 space-y-4">
            {activeChallenges.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <Trophy className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">Join a challenge to see the leaderboard</p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {activeChallenges.map((uc) => (
                    <Button
                      key={uc.id}
                      variant={selectedChallenge === uc.challenge_id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedChallenge(uc.challenge_id)}
                      className="whitespace-nowrap"
                    >
                      {uc.challenge.title}
                    </Button>
                  ))}
                </div>

                {leaderboard && leaderboard.length > 0 ? (
                  <Card>
                    <CardContent className="py-4 space-y-2">
                      {leaderboard.map((participant, index) => (
                        <div
                          key={participant.id}
                          className="flex items-center justify-between py-2 border-b last:border-b-0"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-6 text-center font-bold">
                              {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : index + 1}
                            </span>
                            <span className="font-medium">
                              {participant.display_name || `User ${index + 1}`}
                            </span>
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {participant.current_progress}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="py-8 text-center">
                      <p className="text-muted-foreground">Select a challenge to view rankings</p>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Join Challenge Dialog */}
      <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Join Challenge</DialogTitle>
            <DialogDescription>
              Choose a display name for the leaderboard (optional)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Display Name (optional)</Label>
              <Input
                placeholder="Enter a nickname..."
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Leave empty to appear anonymously on the leaderboard
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowJoinDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleJoin} disabled={joinChallenge.isPending}>
              {joinChallenge.isPending ? "Joining..." : "Join Challenge"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default CommunityHub;
