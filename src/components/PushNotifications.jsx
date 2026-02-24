import React, { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

// Get Firebase config from Firebase Console -> Project Settings -> Your apps -> Web app
const firebaseConfig = {
  apiKey: "AIzaSyDNTnJ8UvCeJKwYJyDYpVNmVsSH65EDabw",
  authDomain: "gigit-a7482.firebaseapp.com",
  projectId: "gigit-a7482",
  storageBucket: "gigit-a7482.firebasestorage.app",
  messagingSenderId: "631488339409",
  appId: "1:631488339409:web:c349fdb3454570e7ad94f0",
  measurementId: "G-7Z93MBM45Q"
};

let firebaseApp = null;
let messaging = null;

// Check if browser supports Firebase Messaging
function isMessagingSupported() {
  return typeof window !== 'undefined' && 
         'Notification' in window && 
         'serviceWorker' in navigator && 
         'PushManager' in window &&
         (window.location.protocol === 'https:' || window.location.hostname === 'localhost');
}

function getFirebaseMessaging() {
  if (!isMessagingSupported()) {
    return null;
  }
  
  try {
    if (!firebaseApp) {
      firebaseApp = initializeApp(firebaseConfig);
    }
    if (!messaging) {
      messaging = getMessaging(firebaseApp);
    }
  } catch (error) {
    console.error('Firebase messaging initialization error:', error);
    return null;
  }
  
  return messaging;
}

export default function PushNotifications() {
  const [permission, setPermission] = useState(
    typeof window !== 'undefined' && 'Notification' in window 
      ? Notification.permission 
      : 'default'
  );

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: user.id });
      return profiles[0] || null;
    },
    enabled: !!user?.id,
  });

  useEffect(() => {
    if (!user?.id || !profile?.id) return;

    const messaging = getFirebaseMessaging();
    if (!messaging) return;

    // Request permission and get token
    const registerToken = async () => {
      try {
        const currentToken = await getToken(messaging, {
          vapidKey: 'BHBcUyl3U34B9dD3NwJkcrB7e83rZqrXN6lkap2jeyD9MiZByBXP8TX20v2NCOwRfpuqRyOxVFdyM00MhYq0SGI'
        });

        if (currentToken && currentToken !== profile.fcm_token) {
          // Save token to user profile
          await base44.entities.UserProfile.update(profile.id, {
            fcm_token: currentToken
          });
          console.log('FCM token registered:', currentToken);
        }
      } catch (error) {
        console.error('Error getting FCM token:', error);
      }
    };

    // Listen for foreground messages
    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('Foreground message received:', payload);
      
      const { notification } = payload;
      if (notification) {
        toast(notification.title, {
          description: notification.body,
          action: payload.data?.url ? {
            label: 'פתח',
            onClick: () => window.location.href = payload.data.url
          } : undefined
        });
      }
    });

    if (permission === 'granted') {
      registerToken();
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [user?.id, profile?.id, profile?.fcm_token, permission]);

  const requestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        const messaging = getFirebaseMessaging();
        const currentToken = await getToken(messaging, {
          vapidKey: 'BHBcUyl3U34B9dD3NwJkcrB7e83rZqrXN6lkap2jeyD9MiZByBXP8TX20v2NCOwRfpuqRyOxVFdyM00MhYq0SGI'
        });

        if (currentToken && profile?.id) {
          await base44.entities.UserProfile.update(profile.id, {
            fcm_token: currentToken
          });
          toast.success('התראות Push הופעלו בהצלחה!');
        }
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast.error('שגיאה בהפעלת התראות');
    }
  };

  // Don't render anything if not supported, permission is already granted, or no user
  if (!isMessagingSupported() || permission === 'granted' || !user?.id) {
    return null;
  }

  // Show prompt if permission is default
  if (permission === 'default') {
    return (
      <div className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white rounded-lg shadow-lg border p-4 z-50">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-10 h-10 bg-[#FF6D00] rounded-full flex items-center justify-center">
            🔔
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 mb-1">קבל התראות על עבודות חדשות</h3>
            <p className="text-sm text-gray-600 mb-3">
              נשלח לך התראה כשיש עבודה חדשה באזור שלך
            </p>
            <div className="flex gap-2">
              <button
                onClick={requestPermission}
                className="px-4 py-2 bg-[#FF6D00] text-white rounded-lg text-sm font-medium hover:bg-[#FF9E40]"
              >
                אפשר התראות
              </button>
              <button
                onClick={() => setPermission('denied')}
                className="px-4 py-2 text-gray-600 text-sm"
              >
                לא עכשיו
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}