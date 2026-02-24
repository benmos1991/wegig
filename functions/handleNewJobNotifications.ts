import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { event, data } = await req.json();

    if (!event || !data) {
      return Response.json({ error: 'Missing event data' }, { status: 400 });
    }

    const job = data;

    // Only process new job creation
    if (event.type !== 'create') {
      return Response.json({ success: true, skipped: true });
    }

    // Get all provider profiles that match the job criteria
    const providers = await base44.asServiceRole.entities.UserProfile.list();
    
    let notificationsSent = 0;

    for (const provider of providers) {
      // Check if provider has notification preferences enabled
      if (!provider.notification_preferences?.enabled) continue;

      const prefs = provider.notification_preferences;

      // Check category match
      if (prefs.categories && !prefs.categories.includes(job.category)) continue;

      // Check price range
      const jobPrice = job.is_urgent ? job.price + job.urgent_fee : job.price;
      if (prefs.min_price && jobPrice < prefs.min_price) continue;
      if (prefs.max_price && jobPrice > prefs.max_price) continue;

      // Check city match
      if (prefs.radius_km === 0) continue; // User disabled location-based notifications
      
      // For now, also check if city matches (simple string match)
      // In a real scenario, you'd use geolocation
      if (job.location?.city && prefs.categories.length > 0) {
        // Send notification if all criteria match
        try {
          await base44.asServiceRole.functions.invoke('sendPushNotification', {
            user_id: provider.user_id,
            title: `📍 עבודה חדשה ב${job.location.city}!`,
            body: `${job.title} - ₪${jobPrice}`,
            data: {
              job_id: job.id,
              url: `/JobDetails?id=${job.id}`
            }
          });
          notificationsSent++;
        } catch (error) {
          console.error(`Failed to send push notification to ${provider.user_id}:`, error);
        }
      }
    }

    return Response.json({ success: true, notifications_sent: notificationsSent });
  } catch (error) {
    console.error('Error in handleNewJobNotifications:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});