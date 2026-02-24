import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { job_id } = await req.json();

    // Get the job details
    const jobs = await base44.asServiceRole.entities.Job.filter({ id: job_id });
    const job = jobs[0];
    
    if (!job) {
      return Response.json({ error: 'Job not found' }, { status: 404 });
    }

    // Get all verified users with notification preferences
    const profiles = await base44.asServiceRole.entities.UserProfile.filter({
      is_verified: true
    });

    const notificationsToSend = [];

    for (const profile of profiles) {
      const prefs = profile.notification_preferences;
      
      // Skip if notifications disabled
      if (!prefs?.enabled) continue;

      // Skip the job creator
      if (profile.user_id === job.requester_id) continue;

      let shouldNotify = false;
      let score = 0;

      // Check category match
      if (prefs.categories?.length > 0) {
        if (prefs.categories.includes(job.category)) {
          shouldNotify = true;
          score += 3;
        } else {
          continue; // Skip if doesn't match selected categories
        }
      } else {
        shouldNotify = true;
        score += 1;
      }

      // Check price range
      if (prefs.min_price && job.price < prefs.min_price) continue;
      if (prefs.max_price && job.price > prefs.max_price) continue;

      // Check location proximity
      if (profile.default_location && job.location) {
        const distance = calculateDistance(
          profile.default_location.lat,
          profile.default_location.lng,
          job.location.lat,
          job.location.lng
        );
        
        if (distance <= (prefs.radius_km || 10)) {
          score += 5;
        } else {
          continue; // Skip if outside radius
        }
      }

      // AI Personalization - analyze user history
      if (prefs.ai_personalization) {
        const userJobs = await base44.asServiceRole.entities.Job.filter({
          provider_id: profile.user_id,
          status: 'completed'
        }, '-created_date', 20);

        if (userJobs.length > 0) {
          // Check if user has done similar jobs
          const similarJobs = userJobs.filter(j => j.category === job.category);
          if (similarJobs.length > 0) {
            score += 4;
          }

          // Check if price is in user's typical range
          const avgPrice = userJobs.reduce((sum, j) => sum + j.price, 0) / userJobs.length;
          if (Math.abs(job.price - avgPrice) < avgPrice * 0.3) {
            score += 2;
          }

          // Use LLM to analyze match quality
          try {
            const llmResponse = await base44.asServiceRole.integrations.Core.InvokeLLM({
              prompt: `
אנא נתח את ההתאמה בין המשתמש לעבודה החדשה:

פרופיל המשתמש:
- מיומנויות: ${profile.skills?.join(', ') || 'לא צוין'}
- ציוד: ${profile.equipment?.join(', ') || 'לא צוין'}
- דירוג: ${profile.rating}
- עבודות שהושלמו: ${profile.jobs_completed}
- היסטוריה: עשה ${similarJobs.length} עבודות בקטגוריה ${job.category}

פרטי העבודה:
- כותרת: ${job.title}
- תיאור: ${job.description}
- קטגוריה: ${job.category}
- מחיר: ₪${job.price}
- ציוד נדרש: ${job.required_equipment?.join(', ') || 'לא צוין'}

האם זו עבודה מתאימה למשתמש? תן ציון מ-0 עד 10 והסבר בקצרה.
              `,
              response_json_schema: {
                type: "object",
                properties: {
                  match_score: { type: "number" },
                  reason: { type: "string" }
                }
              }
            });

            if (llmResponse.match_score >= 7) {
              score += llmResponse.match_score;
            }
          } catch (error) {
            console.error('LLM analysis failed:', error);
          }
        }
      }

      if (shouldNotify && score > 0) {
        notificationsToSend.push({
          user_id: profile.user_id,
          score,
          prefs
        });
      }
    }

    // Sort by score and send notifications
    notificationsToSend.sort((a, b) => b.score - a.score);

    // Send to top matches (Pro users get priority)
    for (const item of notificationsToSend) {
      const profile = profiles.find(p => p.user_id === item.user_id);
      const isPro = profile.is_pro;
      
      // Pro users get all notifications, regular users only high-score ones
      if (isPro || item.score >= 8) {
        await base44.asServiceRole.entities.Notification.create({
          user_id: item.user_id,
          type: 'new_job',
          title: isPro ? '⭐ עבודה חדשה מותאמת אישית!' : '🔔 עבודה חדשה בקרבתך',
          body: `${job.title} - ₪${job.price} • ${job.location?.city || 'מיקום לא צוין'}`,
          data: {
            job_id: job.id,
            match_score: item.score
          }
        });
      }
    }

    return Response.json({ 
      success: true, 
      notifications_sent: notificationsToSend.filter(n => {
        const profile = profiles.find(p => p.user_id === n.user_id);
        return profile.is_pro || n.score >= 8;
      }).length,
      total_matched: notificationsToSend.length
    });

  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

// Haversine formula to calculate distance between two coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(value) {
  return value * Math.PI / 180;
}