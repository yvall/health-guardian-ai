-- Schedule weekly wellness digest every Sunday at 9:00 AM UTC
SELECT cron.schedule(
  'weekly-wellness-digest',
  '0 9 * * 0',
  $$
  SELECT net.http_post(
    url := 'https://qqzeysevhnxyconudtib.supabase.co/functions/v1/send-weekly-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFxemV5c2V2aG54eWNvbnVkdGliIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwOTcyMzAsImV4cCI6MjA4MjY3MzIzMH0.fyYVVOlIjikCP6ufiSstW-wxzbfQN6kQBruZVy7uAdY'
    ),
    body := jsonb_build_object('time', now()::text)
  );
  $$
);