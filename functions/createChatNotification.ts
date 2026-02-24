import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { job_id, sender_id, message_text } = await req.json();

    if (!job_id || !sender_id) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get job to find the other user
    const job = await base44.asServiceRole.entities.Job.get('Job', job_id);
    if (!job) {
      return Response.json({ error: 'Job not found' }, { status: 404 });
    }

    // Determine recipient
    const recipient_id = sender_id === job.requester_id ? job.provider_id : job.requester_id;

    if (!recipient_id) {
      return Response.json({ error: 'Could not determine recipient' }, { status: 400 });
    }

    // Get sender profile for name
    const senderProfiles = await base44.asServiceRole.entities.UserProfile.filter({ 
      user_id: sender_id 
    });
    const senderName = senderProfiles[0]?.phone || 'משתמש';

    // Create notification
    const notification = {
      user_id: recipient_id,
      type: 'new_message',
      title: `הודעה חדשה מ${senderName}`,
      body: message_text?.substring(0, 100) || 'הודעה חדשה',
      data: { job_id }
    };

    await base44.asServiceRole.entities.Notification.create(notification);

    return Response.json({
      success: true,
      message: 'Chat notification created'
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});