import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { event, data } = await req.json();

    if (!event || !data) {
      return Response.json({ error: 'Missing event data' }, { status: 400 });
    }

    // Only process new request creation
    if (event.type !== 'create') {
      return Response.json({ success: true, skipped: true });
    }

    const request = data;

    // Get the job details
    const jobs = await base44.asServiceRole.entities.Job.filter({ id: request.job_id });
    if (!jobs || !jobs[0]) {
      return Response.json({ error: 'Job not found' }, { status: 404 });
    }

    const job = jobs[0];

    // Get provider profile for additional info
    const providerProfiles = await base44.asServiceRole.entities.UserProfile.filter({ user_id: request.provider_id });
    const providerName = providerProfiles[0]?.user_id || 'ספק';

    // Send notification to job requester
    try {
      await base44.asServiceRole.functions.invoke('sendPushNotification', {
        user_id: job.requester_id,
        title: `🔔 בקשה חדשה לעבודה`,
        body: `${providerName} הגיש בקשה עבור "${job.title}"`,
        data: {
          job_id: job.id,
          request_id: request.id,
          url: `/JobDetails?id=${job.id}`
        }
      });

      return Response.json({ success: true, notification_sent: true });
    } catch (error) {
      console.error(`Failed to send notification to requester:`, error);
      return Response.json({ error: error.message }, { status: 500 });
    }
  } catch (error) {
    console.error('Error in handleRequestNotifications:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});