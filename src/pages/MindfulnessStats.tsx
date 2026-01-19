import { useTranslation } from "react-i18next";
import { BarChart3, TrendingUp, TrendingDown, Clock, Target, Flame } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMindfulnessDetailedStats } from "@/hooks/useMindfulnessStats";
import { useMindfulnessStreak } from "@/hooks/useMindfulnessSessions";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { format, parseISO } from "date-fns";

const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"];

const MindfulnessStats = () => {
  const { t } = useTranslation();
  const { data: stats, isLoading } = useMindfulnessDetailedStats(90);
  const { data: streak } = useMindfulnessStreak();

  if (isLoading) {
    return (
      <AppLayout>
        <PageHeader title="Mindfulness Statistics" subtitle="Your practice insights" showBack />
        <div className="px-4 py-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </AppLayout>
    );
  }

  const chartData = stats?.dailyStats.slice(-30).map((d) => ({
    date: format(parseISO(d.date), "MMM d"),
    sessions: d.sessions,
    minutes: d.minutes,
  })) || [];

  return (
    <AppLayout>
      <PageHeader title="Mindfulness Statistics" subtitle="Your practice insights" showBack />

      <div className="px-4 py-6 space-y-4">
        {/* Overview Stats */}
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Target className="w-4 h-4" />
                <span className="text-xs">Total Sessions</span>
              </div>
              <p className="text-2xl font-bold">{stats?.totalSessions || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Clock className="w-4 h-4" />
                <span className="text-xs">Total Minutes</span>
              </div>
              <p className="text-2xl font-bold">{stats?.totalMinutes || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Flame className="w-4 h-4" />
                <span className="text-xs">Current Streak</span>
              </div>
              <p className="text-2xl font-bold">{streak?.current_streak || 0} days</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                {(stats?.weekOverWeekChange || 0) >= 0 ? (
                  <TrendingUp className="w-4 h-4 text-green-500" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-red-500" />
                )}
                <span className="text-xs">This Week</span>
              </div>
              <p className="text-2xl font-bold">{stats?.thisWeekSessions || 0}</p>
            </CardContent>
          </Card>
        </div>

        {/* Practice History Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Practice History (30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <Tooltip />
                  <Line type="monotone" dataKey="minutes" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">No data yet</p>
            )}
          </CardContent>
        </Card>

        {/* Session Type Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Session Types</CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.sessionTypeStats && stats.sessionTypeStats.length > 0 ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width={120} height={120}>
                  <PieChart>
                    <Pie
                      data={stats.sessionTypeStats}
                      dataKey="count"
                      nameKey="type"
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={50}
                    >
                      {stats.sessionTypeStats.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {stats.sessionTypeStats.map((stat, index) => (
                    <div key={stat.type} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="text-sm capitalize">{stat.type.replace("_", " ")}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">{stat.count} ({Math.round(stat.percentage)}%)</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4">No sessions yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default MindfulnessStats;