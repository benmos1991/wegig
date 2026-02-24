import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user profile and activity history
    const [profiles, activities, userJobs] = await Promise.all([
      base44.entities.UserProfile.filter({ user_id: user.id }),
      base44.entities.UserActivity.filter({ user_id: user.id }, '-created_date', 50),
      base44.entities.Job.filter({ 
        $or: [
          { requester_id: user.id },
          { provider_id: user.id }
        ]
      }, '-created_date', 20)
    ]);

    const profile = profiles[0];

    // Get all open jobs for recommendations
    const openJobs = await base44.entities.Job.filter({ status: 'open' }, '-created_date', 100);

    // Prepare context for AI
    const userContext = {
      skills: profile?.skills || [],
      notification_preferences: profile?.notification_preferences || {},
      recent_searches: activities.filter(a => a.activity_type === 'search').slice(0, 10).map(a => a.search_query || a.category),
      viewed_categories: [...new Set(activities.filter(a => a.category).map(a => a.category))],
      completed_jobs: userJobs.filter(j => j.status === 'completed' && j.provider_id === user.id).length,
      posted_jobs: userJobs.filter(j => j.requester_id === user.id).length,
      preferred_locations: [...new Set(activities.filter(a => a.location?.city).map(a => a.location.city))],
      rating: profile?.rating || 5.0
    };

    // Use AI to generate personalized recommendations
    const recommendationsPrompt = `
אתה מערכת חכמה להמלצת עבודות בפלטפורמת GigIt.

פרופיל משתמש:
- כישורים: ${userContext.skills.join(', ') || 'לא צוין'}
- חיפושים אחרונים: ${userContext.recent_searches.join(', ') || 'אין'}
- קטגוריות מעניינות: ${userContext.viewed_categories.join(', ') || 'אין'}
- עבודות שהושלמו: ${userContext.completed_jobs}
- עבודות שפורסמו: ${userContext.posted_jobs}
- מיקומים מועדפים: ${userContext.preferred_locations.join(', ') || 'אין'}
- דירוג: ${userContext.rating}

עבודות פתוחות זמינות:
${openJobs.slice(0, 20).map(j => `- ${j.id}: ${j.title} (${j.category}) ב${j.location?.city || 'לא ידוע'} תמורת ₪${j.price}`).join('\n')}

משימה: נתח את ההתנהגות של המשתמש והמלץ על 5 העבודות המתאימות ביותר עבורו.
שקול:
1. כישורים ותחומי עניין של המשתמש
2. העדפות מיקום
3. דפוסי חיפוש אחרונים
4. התאמת קטגוריית עבודה
5. תאימות טווח מחירים

החזר רק מזהי עבודות שמתאימים הכי טוב, עם סיבה קצרה בעברית לכל אחת.
`;

    const aiResponse = await base44.integrations.Core.InvokeLLM({
      prompt: recommendationsPrompt,
      add_context_from_internet: false,
      response_json_schema: {
        type: "object",
        properties: {
          recommended_jobs: {
            type: "array",
            items: {
              type: "object",
              properties: {
                job_id: { type: "string" },
                reason: { type: "string" },
                match_score: { type: "number" }
              }
            }
          }
        }
      }
    });

    // Get full job details for recommended jobs
    const recommendedJobIds = aiResponse.recommended_jobs.map(r => r.job_id);
    const recommendedJobs = openJobs.filter(j => recommendedJobIds.includes(j.id)).map(job => {
      const recommendation = aiResponse.recommended_jobs.find(r => r.job_id === job.id);
      return {
        ...job,
        recommendation_reason: recommendation?.reason,
        match_score: recommendation?.match_score
      };
    });

    // For job posters - recommend suitable providers
    let providerRecommendations = [];
    if (userContext.posted_jobs > 0) {
      const userOpenJobs = openJobs.filter(j => j.requester_id === user.id);
      
      if (userOpenJobs.length > 0) {
        const allProviders = await base44.entities.UserProfile.filter({ 
          skills: { $exists: true }
        }, '', 50);

        const providerPrompt = `
אתה מתאים ספקי שירות לבקשות עבודה.

עבודות שפורסמו על ידי המשתמש:
${userOpenJobs.map(j => `- ${j.title} (${j.category}) - ${j.description?.substring(0, 100)}`).join('\n')}

ספקים זמינים:
${allProviders.slice(0, 30).map(p => `- ${p.user_id}: כישורים: ${p.skills?.join(', ') || 'אין'}, דירוג: ${p.rating || 5.0}, הושלמו: ${p.jobs_completed || 0}`).join('\n')}

משימה: המלץ על 3 הספקים המתאימים ביותר לעבודות של המשתמש.
שקול התאמת כישורים, דירוג וניסיון. כתוב את הסיבות בעברית.
`;

        const providerResponse = await base44.integrations.Core.InvokeLLM({
          prompt: providerPrompt,
          add_context_from_internet: false,
          response_json_schema: {
            type: "object",
            properties: {
              recommended_providers: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    user_id: { type: "string" },
                    reason: { type: "string" }
                  }
                }
              }
            }
          }
        });

        providerRecommendations = providerResponse.recommended_providers.map(r => {
          const provider = allProviders.find(p => p.user_id === r.user_id);
          return {
            ...provider,
            recommendation_reason: r.reason
          };
        });
      }
    }

    return Response.json({
      recommended_jobs: recommendedJobs,
      recommended_providers: providerRecommendations,
      user_context: userContext
    });

  } catch (error) {
    console.error('Error in getRecommendations:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});