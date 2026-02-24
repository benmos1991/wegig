import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { initializeApp, cert } from 'npm:firebase-admin@12.0.0/app';
import { getMessaging } from 'npm:firebase-admin@12.0.0/messaging';

let firebaseApp = null;

function getFirebaseApp() {
  if (!firebaseApp) {
    const serviceAccount = JSON.parse(Deno.env.get('FIREBASE_SERVICE_ACCOUNT'));
    firebaseApp = initializeApp({
      credential: cert(serviceAccount)
    });
  }
  return firebaseApp;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { user_id, title, body, data } = await req.json();

    if (!user_id || !title) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get user profile with FCM token
    const profiles = await base44.asServiceRole.entities.UserProfile.filter({ user_id });
    const profile = profiles[0];

    if (!profile?.fcm_token) {
      return Response.json({ 
        success: false, 
        message: 'User does not have FCM token registered' 
      });
    }

    // Send push notification
    const app = getFirebaseApp();
    const messaging = getMessaging(app);

    const message = {
      token: profile.fcm_token,
      notification: {
        title,
        body: body || ''
      },
      data: data || {},
      webpush: {
        fcmOptions: {
          link: data?.url || '/'
        }
      }
    };

    const response = await messaging.send(message);

    return Response.json({ 
      success: true, 
      messageId: response 
    });
  } catch (error) {
    console.error('Push notification error:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
});