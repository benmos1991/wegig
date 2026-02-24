import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { job_id, status, requester_id, provider_id } = await req.json();

    if (!job_id || !status) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const statusMessages = {
      claimed: { title: 'עבודה נתפסה ✅', body: 'מבצע קיבל את העבודה שלך' },
      in_progress: { title: 'עבודה בתהליך 🚀', body: 'המבצע התחיל בעבודה' },
      provider_arrived: { title: 'המבצע הגיע 📍', body: 'המבצע הגיע למיקום' },
      completed: { title: 'עבודה הושלמה 🎉', body: 'העבודה הושלמה בהצלחה' },
      cancelled: { title: 'עבודה בוטלה ❌', body: 'העבודה בוטלה' }
    };

    const message = statusMessages[status];
    if (!message) {
      return Response.json({ error: 'Invalid status' }, { status: 400 });
    }

    // Send notification to both requester and provider
    const notificationsToCreate = [];

    if (requester_id) {
      notificationsToCreate.push({
        user_id: requester_id,
        type: 'job_' + status,
        title: message.title,
        body: message.body,
        data: { job_id }
      });
    }

    if (provider_id && provider_id !== requester_id) {
      notificationsToCreate.push({
        user_id: provider_id,
        type: 'job_' + status,
        title: message.title,
        body: message.body,
        data: { job_id }
      });
    }

    if (notificationsToCreate.length > 0) {
      await base44.asServiceRole.entities.Notification.bulkCreate(notificationsToCreate);
    }

    return Response.json({
      success: true,
      message: 'Notifications created',
      count: notificationsToCreate.length
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});