import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { user_id, type, title, body, data } = await req.json();

    if (!user_id || !type || !title) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Create notification
    const notification = await base44.asServiceRole.entities.Notification.create({
      user_id,
      type,
      title,
      body: body || '',
      data: data || {},
      is_read: false
    });

    // Send push notification
    try {
      await base44.asServiceRole.functions.invoke('sendPushNotification', {
        user_id,
        title,
        body: body || '',
        data
      });
    } catch (error) {
      console.error('Failed to send push notification:', error);
    }

    return Response.json({ success: true, notification });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});