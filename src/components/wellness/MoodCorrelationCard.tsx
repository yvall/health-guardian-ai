import { TrendingUp, TrendingDown, Minus, BarChart3, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useMoodCorrelation } from "@/hooks/useMoodCorrelation";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, AreaChart, Area, ComposedChart, Bar } from "recharts";
import { format, parseISO } from "date-fns";

const moodLabels: Record<number, string> = {
  1: "Sad",
  2: "Low",
  3: "Okay",
  4: "Good",
  5: "Great",
};

const chartConfig = {
  moodValue: {
    label: "Mood",
    color: "hsl(var(--primary))",
  },
  totalActivities: {
    label: "Activities",
    color: "hsl(var(--chart-2))",
  },
};

export function MoodCorrelationCard() {
  const { data, isLoading } = useMoodCorrelation(30);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-muted rounded w-1/3" />
            <div className="h-32 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || !data.hasEnoughData) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            Mood & Activity Correlation
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-muted-foreground text-center py-4">
            Track your mood for at least 5 days to see how activities affect your wellbeing.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { correlation, averageMoodWithActivities, averageMoodWithoutActivities, moodImprovement, dataPoints } = data;

  // Prepare chart data - only include days with mood data
  const chartData = dataPoints
    .filter((d) => d.moodValue !== null)
    .slice(-14) // Show last 14 days with data
    .map((d) => ({
      ...d,
      displayDate: format(parseISO(d.date), "MMM d"),
      moodLabel: d.moodValue ? moodLabels[d.moodValue] : "",
    }));

  const getCorrelationBadge = () => {
    if (correlation >= 0.3) {
      return (
        <Badge className="bg-green-500/10 text-green-600 border-0">
          <TrendingUp className="w-3 h-3 mr-1" />
          Positive
        </Badge>
      );
    } else if (correlation <= -0.3) {
      return (
        <Badge className="bg-destructive/10 text-destructive border-0">
          <TrendingDown className="w-3 h-3 mr-1" />
          Negative
        </Badge>
      );
    }
    return (
      <Badge className="bg-muted text-muted-foreground border-0">
        <Minus className="w-3 h-3 mr-1" />
        Neutral
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            Mood & Activity Correlation
          </CardTitle>
          {getCorrelationBadge()}
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-4">
        {/* Insight Summary */}
        {moodImprovement > 0 && (
          <div className="flex items-start gap-2 p-3 bg-green-500/10 rounded-lg">
            <Sparkles className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-700 dark:text-green-400">
              Your mood is <strong>{moodImprovement}% higher</strong> on days you complete wellness activities!
            </p>
          </div>
        )}
        {moodImprovement < 0 && (
          <div className="flex items-start gap-2 p-3 bg-muted rounded-lg">
            <Sparkles className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Keep tracking to discover patterns between your activities and mood.
            </p>
          </div>
        )}
        {moodImprovement === 0 && (
          <div className="flex items-start gap-2 p-3 bg-muted rounded-lg">
            <Sparkles className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Continue logging your mood and completing activities to see patterns.
            </p>
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-muted/30 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-primary">{averageMoodWithActivities.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground">Avg mood w/ activities</div>
          </div>
          <div className="bg-muted/30 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-foreground">{averageMoodWithoutActivities.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground">Avg mood w/o activities</div>
          </div>
        </div>

        {/* Chart */}
        {chartData.length >= 3 && (
          <div className="h-32">
            <ChartContainer config={chartConfig} className="h-full w-full">
              <ComposedChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <XAxis
                  dataKey="displayDate"
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  yAxisId="mood"
                  domain={[1, 5]}
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  ticks={[1, 2, 3, 4, 5]}
                />
                <YAxis
                  yAxisId="activities"
                  orientation="right"
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  hide
                />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-popover border rounded-lg shadow-lg p-2 text-sm">
                          <div className="font-medium">{data.displayDate}</div>
                          <div className="text-muted-foreground">
                            Mood: {data.moodLabel || "N/A"}
                          </div>
                          <div className="text-muted-foreground">
                            Activities: {data.totalActivities}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  yAxisId="activities"
                  dataKey="totalActivities"
                  fill="hsl(var(--chart-2))"
                  opacity={0.3}
                  radius={[2, 2, 0, 0]}
                />
                <Line
                  yAxisId="mood"
                  type="monotone"
                  dataKey="moodValue"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--primary))", r: 3 }}
                  connectNulls
                />
              </ComposedChart>
            </ChartContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
