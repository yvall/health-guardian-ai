import { Sparkles, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useMoodInsights } from '@/hooks/useMoodInsights';
import { useNavigate } from 'react-router-dom';

export function CompactInsightsCard() {
  const { data: insights, isLoading } = useMoodInsights();
  const navigate = useNavigate();

  const triggers = insights?.filter(i => i.insight_type === 'trigger') || [];
  const patterns = insights?.filter(i => i.insight_type === 'pattern') || [];
  const hasInsights = triggers.length > 0 || patterns.length > 0;

  if (isLoading) {
    return null;
  }

  return (
    <Card 
      className="cursor-pointer hover:shadow-md transition-all"
      onClick={() => navigate('/mental/insights')}
    >
      <CardContent className="p-3 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-sm text-foreground">AI Insights</h3>
          <p className="text-xs text-muted-foreground">
            {hasInsights 
              ? `${triggers.length} triggers, ${patterns.length} patterns detected`
              : "Analyze your journal patterns"}
          </p>
        </div>
        {hasInsights && (
          <Badge variant="secondary" className="text-xs">
            {triggers.length + patterns.length}
          </Badge>
        )}
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </CardContent>
    </Card>
  );
}
