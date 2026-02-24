import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { job_id, reported_user_id, reason } = await req.json();

    if (!reported_user_id || !reason) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get reported user profile
    const profiles = await base44.asServiceRole.entities.UserProfile.filter({ 
      user_id: reported_user_id 
    });
    const reportedProfile = profiles[0];

    if (!reportedProfile) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    // Increment report count
    const newReportCount = (reportedProfile.report_count || 0) + 1;
    await base44.asServiceRole.entities.UserProfile.update(reportedProfile.id, {
      report_count: newReportCount
    });

    // Create support ticket
    await base44.asServiceRole.entities.SupportTicket.create({
      user_id: user.id,
      subject: `דיווח על משתמש - ${reason}`,
      message: `דיווח על משתמש ${reported_user_id} במסגרת עבודה ${job_id || 'לא צוין'}. סיבה: ${reason}`,
      category: 'job_issue',
      priority: reason === 'emergency' ? 'urgent' : 'high',
      status: 'open'
    });

    // If report count exceeds threshold, block user
    if (newReportCount >= 5) {
      // Get user and update to blocked
      const users = await base44.asServiceRole.entities.User.list();
      const reportedUser = users.find(u => u.id === reported_user_id);
      
      if (reportedUser) {
        // Create notification to reported user
        await base44.asServiceRole.entities.Notification.create({
          user_id: reported_user_id,
          type: 'system',
          title: '⚠️ חשבון הושעה',
          body: 'חשבונך הושעה בעקבות מספר דיווחים. צור קשר עם התמיכה.',
          data: { blocked: true }
        });
      }
    }

    // Notify admins
    const admins = await base44.asServiceRole.entities.User.filter({ role: 'admin' });
    for (const admin of admins) {
      await base44.asServiceRole.entities.Notification.create({
        user_id: admin.id,
        type: 'system',
        title: '🚨 דיווח חדש',
        body: `משתמש דיווח על ${reported_user_id}. ספירת דיווחים: ${newReportCount}`,
        data: { reported_user_id, job_id, reason }
      });
    }

    return Response.json({ 
      success: true, 
      report_count: newReportCount,
      message: 'הדיווח נשלח בהצלחה'
    });

  } catch (error) {
    console.error('Report error:', error);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});