import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Get all users
    const allUsers = await base44.asServiceRole.entities.User.list();
    
    // Get all existing profiles
    const allProfiles = await base44.asServiceRole.entities.UserProfile.list();
    const profileUserIds = new Set(allProfiles.map(p => p.user_id));

    const missingProfiles = allUsers.filter(u => !profileUserIds.has(u.id));

    // Create default profiles for users without one
    const newProfiles = [];
    for (const u of missingProfiles) {
      const defaultProfile = {
        user_id: u.id,
        phone: '',
        is_verified: false,
        is_pro: false,
        launch_promotion_started: new Date().toISOString(),
        launch_promotion_notified: false,
        availability_status: 'offline',
        weekly_schedule: {},
        skills: [],
        equipment: [],
        rating: 0,
        total_ratings: 0,
        timeliness_avg: 0,
        quality_avg: 0,
        communication_avg: 0,
        wallet_balance: 0,
        total_earned: 0,
        jobs_completed: 0,
        kyc_status: 'pending',
        badges: [],
        notification_preferences: {
          enabled: true,
          categories: [],
          radius_km: 10,
          ai_personalization: true
        },
        seen_subscription_offer: false,
        language: 'he',
        blocked_users: [],
        report_count: 0
      };

      newProfiles.push(defaultProfile);
    }

    if (newProfiles.length > 0) {
      await base44.asServiceRole.entities.UserProfile.bulkCreate(newProfiles);
    }

    return Response.json({
      success: true,
      totalUsers: allUsers.length,
      existingProfiles: allProfiles.length,
      createdProfiles: newProfiles.length,
      message: `נוצרו ${newProfiles.length} פרופילים חדשים מתוך ${allUsers.length} משתמשים`
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});