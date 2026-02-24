import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json();
    
    // Get job details
    const job = await base44.asServiceRole.entities.Job.filter({ id: payload.event.entity_id });
    if (!job || job.length === 0) {
      return Response.json({ error: 'Job not found' }, { status: 404 });
    }
    
    const jobData = job[0];
    
    // Get Google Calendar access token
    const accessToken = await base44.asServiceRole.connectors.getAccessToken('googlecalendar');
    
    // Prepare calendar event
    const event = {
      summary: `🔧 עבודה: ${jobData.title}`,
      description: `${jobData.description}\n\n📍 מיקום: ${jobData.location?.address || ''}, ${jobData.location?.city || ''}\n💰 מחיר: ₪${jobData.price}`,
      location: jobData.location?.address ? `${jobData.location.address}, ${jobData.location.city}` : jobData.location?.city,
      start: {
        dateTime: new Date().toISOString(),
        timeZone: 'Asia/Jerusalem'
      },
      end: {
        dateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
        timeZone: 'Asia/Jerusalem'
      },
      colorId: '10' // Green color for GigIt jobs
    };
    
    // Add to Google Calendar
    const calendarResponse = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(event)
      }
    );
    
    if (!calendarResponse.ok) {
      const error = await calendarResponse.text();
      console.error('Google Calendar API error:', error);
      return Response.json({ error: 'Failed to add to calendar', details: error }, { status: 500 });
    }
    
    const calendarEvent = await calendarResponse.json();
    
    return Response.json({ 
      success: true, 
      message: 'Job added to Google Calendar',
      eventId: calendarEvent.id,
      eventLink: calendarEvent.htmlLink
    });
    
  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});