import React from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '../utils';
import { 
  Bell, 
  BellOff,
  ChevronLeft,
  Loader2,
  CheckCheck,
  Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { toast } from 'sonner';

const notificationIcons = {
  new_job: '💼',
  new_message: '💬',
  job_claimed: '✅',
  job_in_progress: '🚀',
  job_provider_arrived: '📍',
  job_completed: '🎉',
  payment: '💰',
  system: '📢'
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return base44.entities.Notification.filter({ user_id: user.id }, '-created_date', 50);
    },
    enabled: !!user?.id,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId) => {
      return base44.entities.Notification.update(notificationId, { is_read: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications', user?.id]);
      queryClient.invalidateQueries(['unreadNotifications', user?.id]);
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const unread = notifications.filter(n => !n.is_read);
      await Promise.all(unread.map(n => 
        base44.entities.Notification.update(n.id, { is_read: true })
      ));
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications', user?.id]);
      queryClient.invalidateQueries(['unreadNotifications', user?.id]);
      toast.success('כל התראות סומנו כנקראו');
    },
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (notificationId) => {
      return base44.entities.Notification.delete(notificationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications', user?.id]);
      queryClient.invalidateQueries(['unreadNotifications', user?.id]);
      toast.success('ההתראה נמחקה');
    },
  });

  const handleNotificationClick = (notification) => {
    if (!notification.is_read) {
      markAsReadMutation.mutate(notification.id);
    }

    // Navigate based on notification data
    if (notification.data?.job_id) {
      navigate(createPageUrl('JobDetails') + `?id=${notification.data.job_id}`);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B5E20]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate(-1)} className="p-2 -mr-2">
                <ChevronLeft className="w-6 h-6 rotate-180" />
              </button>
              <div>
                <h1 className="text-xl font-bold">התראות</h1>
                {unreadCount > 0 && (
                  <p className="text-sm text-gray-500">{unreadCount} התראות חדשות</p>
                )}
              </div>
            </div>
            {unreadCount > 0 && (
              <Button
                onClick={() => markAllAsReadMutation.mutate()}
                disabled={markAllAsReadMutation.isPending}
                variant="ghost"
                size="sm"
              >
                <CheckCheck className="w-4 h-4 ml-1" />
                סמן הכל כנקרא
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {notifications.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <BellOff className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">אין התראות</h3>
            <p className="text-gray-500 mb-4">התראות על עבודות חדשות יופיעו כאן</p>
            <Button
              onClick={() => navigate(createPageUrl('NotificationSettings'))}
              variant="outline"
            >
              הגדרות התראות
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((notification) => (
              <Card
                key={notification.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  !notification.is_read ? 'border-[#1B5E20] border-l-4 bg-[#1B5E20]/5' : ''
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 text-2xl">
                      {notificationIcons[notification.type] || '📬'}
                    </div>
                    <div 
                      className="flex-1 min-w-0"
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className={`font-semibold text-sm ${!notification.is_read ? 'text-[#1B5E20]' : ''}`}>
                          {notification.title}
                        </h3>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {!notification.is_read && (
                            <Badge className="bg-[#FF6D00] text-white">חדש</Badge>
                          )}
                          {!notification.is_read && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                markAsReadMutation.mutate(notification.id);
                              }}
                              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                              title="סמן כנקרא"
                            >
                              <CheckCheck className="w-4 h-4 text-gray-400 hover:text-[#1B5E20]" />
                            </button>
                          )}
                        </div>
                      </div>
                      {notification.body && (
                        <p className="text-sm text-gray-600 mb-2">{notification.body}</p>
                      )}
                      <p className="text-xs text-gray-400">
                        {format(new Date(notification.created_date), 'dd MMM yyyy, HH:mm', { locale: he })}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotificationMutation.mutate(notification.id);
                      }}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-600" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}