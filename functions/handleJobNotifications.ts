import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { event, data, old_data } = await req.json();

    if (!event || !data) {
      return Response.json({ error: 'Missing event data' }, { status: 400 });
    }

    const job = data;
    let notifications = [];

    // Job was claimed
    if (event.type === 'update' && old_data?.status === 'open' && job.status === 'claimed') {
      notifications.push({
        user_id: job.requester_id,
        type: 'job_claimed',
        title: '🎉 העבודה שלך נלקחה!',
        body: `מבצע לקח את העבודה "${job.title}"`,
        data: { job_id: job.id }
      });
    }

    // Provider started job (status changed to in_progress)
    if (event.type === 'update' && old_data?.status === 'claimed' && job.status === 'in_progress') {
      notifications.push({
        user_id: job.requester_id,
        type: 'job_started',
        title: '🚀 המבצע יצא לדרך!',
        body: `המבצע יצא לבצע את העבודה "${job.title}"`,
        data: { job_id: job.id }
      });
    }

    // Provider arrived at location
    if (event.type === 'update' && old_data?.status === 'in_progress' && job.status === 'provider_arrived') {
      notifications.push({
        user_id: job.requester_id,
        type: 'job_started',
        title: '📍 המבצע הגיע!',
        body: `המבצע הגיע למיקום העבודה "${job.title}"`,
        data: { job_id: job.id }
      });
    }

    // Job was completed
    if (event.type === 'update' && old_data?.status !== 'completed' && job.status === 'completed') {
      if (job.provider_id) {
        notifications.push({
          user_id: job.provider_id,
          type: 'job_completed',
          title: '✅ העבודה הושלמה!',
          body: `העבודה "${job.title}" הושלמה בהצלחה`,
          data: { job_id: job.id }
        });
      }
    }

    // Job was cancelled
    if (event.type === 'update' && old_data?.status !== 'cancelled' && job.status === 'cancelled') {
      if (job.provider_id) {
        notifications.push({
          user_id: job.provider_id,
          type: 'system',
          title: '❌ העבודה בוטלה',
          body: `העבודה "${job.title}" בוטלה על ידי המזמין`,
          data: { job_id: job.id }
        });
      }
    }

    // Create all notifications
    for (const notif of notifications) {
      await base44.asServiceRole.entities.Notification.create(notif);
    }

    return Response.json({ success: true, notifications_sent: notifications.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});