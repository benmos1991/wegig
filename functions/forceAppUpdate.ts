import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || user.role !== 'admin') {
      return Response.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 403 }
      );
    }

    const timestamp = new Date().toISOString();
    
    // Get all user profiles
    const allProfiles = await base44.asServiceRole.entities.UserProfile.list('', 10000);
    
    // Update all profiles with new timestamp
    const updatePromises = allProfiles.map(profile =>
      base44.asServiceRole.entities.UserProfile.update(profile.id, {
        force_update_at: timestamp
      })
    );

    await Promise.all(updatePromises);

    return Response.json({
      success: true,
      message: `Updated ${allProfiles.length} users to force app refresh`,
      timestamp
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});