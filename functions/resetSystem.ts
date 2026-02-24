import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Verify admin access
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Delete all jobs
    const allJobs = await base44.asServiceRole.entities.Job.list('', 100000);
    for (const job of allJobs) {
      await base44.asServiceRole.entities.Job.delete(job.id);
    }

    // Delete all transactions
    const allTransactions = await base44.asServiceRole.entities.Transaction.list('', 100000);
    for (const transaction of allTransactions) {
      await base44.asServiceRole.entities.Transaction.delete(transaction.id);
    }

    // Delete all non-admin user profiles (keep admin profiles)
    const allProfiles = await base44.asServiceRole.entities.UserProfile.list('', 100000);
    const adminUsers = await base44.asServiceRole.entities.User.filter({ role: 'admin' });
    const adminUserIds = adminUsers.map(u => u.id);
    
    for (const profile of allProfiles) {
      if (!adminUserIds.includes(profile.user_id)) {
        await base44.asServiceRole.entities.UserProfile.delete(profile.id);
      }
    }

    // Delete all chat messages
    const allMessages = await base44.asServiceRole.entities.ChatMessage.list('', 100000);
    for (const message of allMessages) {
      await base44.asServiceRole.entities.ChatMessage.delete(message.id);
    }

    // Delete all reviews
    const allReviews = await base44.asServiceRole.entities.Review.list('', 100000);
    for (const review of allReviews) {
      await base44.asServiceRole.entities.Review.delete(review.id);
    }

    // Delete all notifications
    const allNotifications = await base44.asServiceRole.entities.Notification.list('', 100000);
    for (const notification of allNotifications) {
      await base44.asServiceRole.entities.Notification.delete(notification.id);
    }

    return Response.json({ 
      success: true, 
      message: 'המערכת אופסה בהצלחה',
      deleted: {
        jobs: allJobs.length,
        transactions: allTransactions.length,
        profiles: allProfiles.filter(p => !adminUserIds.includes(p.user_id)).length,
        messages: allMessages.length,
        reviews: allReviews.length,
        notifications: allNotifications.length
      }
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});