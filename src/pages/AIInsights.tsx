import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { InsightsCard } from "@/components/journals/InsightsCard";

const AIInsights = () => {
  return (
    <AppLayout>
      <PageHeader title="AI Insights" subtitle="Patterns and triggers from your journals" showBack />
      <div className="px-4 py-6">
        <InsightsCard />
      </div>
    </AppLayout>
  );
};

export default AIInsights;
