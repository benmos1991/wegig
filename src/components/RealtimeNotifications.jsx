import React, { useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function RealtimeNotifications() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  useEffect(() => {
    if (!user?.id) return;

    // Subscribe to notifications
    const unsubscribe = base44.entities.Notification.subscribe((event) => {
      if (event.type === 'create' && event.data.user_id === user.id) {
        const notification = event.data;

        // Determine action based on notification type
        let action = undefined;
        if (notification.data?.job_id) {
          action = {
            label: 'צפה',
            onClick: () => navigate(createPageUrl('JobDetails') + `?id=${notification.data.job_id}`)
          };
        }

        // Show toast notification with icon
        const icons = {
          'new_job': '💼',
          'new_message': '💬',
          'job_claimed': '✅',
          'job_in_progress': '🚀',
          'job_provider_arrived': '📍',
          'job_completed': '🎉',
          'payment': '💰'
        };

        const icon = icons[notification.type] || '📬';

        toast(`${icon} ${notification.title}`, {
          description: notification.body,
          duration: 5000,
          action
        });

        // Invalidate notifications query to update badge
        queryClient.invalidateQueries({ queryKey: ['unreadNotifications', user.id] });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [user?.id, navigate, queryClient]);

  return null;
}