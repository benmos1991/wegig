import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { job_id } = await req.json();

    if (!job_id) {
      return Response.json({ error: 'Missing job_id' }, { status: 400 });
    }

    // Get job details
    const job = await base44.asServiceRole.entities.Job.get('Job', job_id);
    if (!job) {
      return Response.json({ error: 'Job not found' }, { status: 404 });
    }

    // Get all verified providers
    const providers = await base44.asServiceRole.entities.UserProfile.filter({ 
      is_verified: true 
    });

    // Create notifications for each provider
    const notifications = providers.map(provider => ({
      user_id: provider.user_id,
      type: 'new_job',
      title: `עבודה חדשה: ${job.title}`,
      body: `מחיר: ₪${job.price} | ${job.location?.city || 'לא צוין'}`,
      data: { job_id: job.id }
    }));

    await base44.asServiceRole.entities.Notification.bulkCreate(notifications);

    return Response.json({
      success: true,
      message: `Created ${notifications.length} notifications`,
      count: notifications.length
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});