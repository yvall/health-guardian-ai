import { useState } from 'react';
import { Sparkles, TrendingUp, AlertCircle, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useMoodInsights, useAnalyzePatterns } from '@/hooks/useMoodInsights';

export function InsightsCard() {
  const { data: insights, isLoading } = useMoodInsights();
  const analyzePatterns = useAnalyzePatterns();
  const [expanded, setExpanded] = useState(false);

  const triggers = insights?.filter(i => i.insight_type === 'trigger') || [];
  const patterns = insights?.filter(i => i.insight_type === 'pattern') || [];

  const hasInsights = triggers.length > 0 || patterns.length > 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Insights
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => analyzePatterns.mutate()}
            disabled={analyzePatterns.isPending}
          >
            <RefreshCw className={`w-4 h-4 mr-1 ${analyzePatterns.isPending ? 'animate-spin' : ''}`} />
            {analyzePatterns.isPending ? 'Analyzing...' : 'Refresh'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading insights...</p>
        ) : !hasInsights ? (
          <div className="text-center py-4">
            <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No insights yet. Add more journal entries and mood records, then click Refresh.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {triggers.length > 0 && (
              <div>
                <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Mood Triggers
                </h4>
                <div className="space-y-2">
                  {triggers.slice(0, expanded ? undefined : 3).map((trigger) => (
                    <div key={trigger.id} className="flex items-center gap-2 text-sm">
                      <Badge variant={trigger.metadata?.mood_impact === 'positive' ? 'default' : 'destructive'}>
                        {trigger.metadata?.mood_impact === 'positive' ? '↑' : '↓'}
                      </Badge>
                      <span>{trigger.content}</span>
                      {trigger.metadata?.frequency && (
                        <span className="text-xs text-muted-foreground">({trigger.metadata.frequency})</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {patterns.length > 0 && (
              <div>
                <h4 className="font-medium text-sm mb-2">Patterns</h4>
                <div className="space-y-2">
                  {patterns.slice(0, expanded ? undefined : 2).map((pattern) => (
                    <div key={pattern.id} className="text-sm p-2 bg-muted/50 rounded-lg">
                      <p className="font-medium">{pattern.content}</p>
                      {pattern.metadata?.description && (
                        <p className="text-xs text-muted-foreground mt-1">{pattern.metadata.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(triggers.length > 3 || patterns.length > 2) && (
              <Button variant="ghost" size="sm" className="w-full" onClick={() => setExpanded(!expanded)}>
                {expanded ? <ChevronUp className="w-4 h-4 mr-1" /> : <ChevronDown className="w-4 h-4 mr-1" />}
                {expanded ? 'Show Less' : 'Show More'}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
