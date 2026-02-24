import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { event, data } = await req.json();

    if (!event || !data || event.type !== 'create') {
      return Response.json({ success: true, notification_sent: 0 });
    }

    const message = data;

    // Get job details
    const jobs = await base44.asServiceRole.entities.Job.filter({ id: message.job_id });
    if (jobs.length === 0) {
      return Response.json({ error: 'Job not found' }, { status: 404 });
    }

    const job = jobs[0];

    // Determine recipient (send to the other person in the conversation)
    let recipient_id;
    if (message.sender_id === job.requester_id) {
      recipient_id = job.provider_id;
    } else {
      recipient_id = job.requester_id;
    }

    if (!recipient_id) {
      return Response.json({ success: true, notification_sent: 0 });
    }

    // Get sender info
    const senderProfiles = await base44.asServiceRole.entities.UserProfile.filter({ user_id: message.sender_id });
    const senderProfile = senderProfiles[0];
    const senderUsers = await base44.asServiceRole.entities.User.filter({ id: message.sender_id });
    const senderName = senderUsers[0]?.full_name || 'משתמש';

    // Create notification
    await base44.asServiceRole.entities.Notification.create({
      user_id: recipient_id,
      type: 'system',
      title: `💬 הודעה חדשה מ${senderName}`,
      body: message.type === 'text' ? message.message.substring(0, 50) : '📷 תמונה',
      data: { job_id: job.id, message_id: message.id }
    });

    return Response.json({ success: true, notification_sent: 1 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});