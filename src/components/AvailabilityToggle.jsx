import React from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function AvailabilityToggle({ profile }) {
  const queryClient = useQueryClient();
  const isAvailable = profile?.availability_status === 'available';

  const toggleMutation = useMutation({
    mutationFn: async (newStatus) => {
      return base44.entities.UserProfile.update(profile.id, {
        availability_status: newStatus
      });
    },
    onSuccess: (data, newStatus) => {
      queryClient.invalidateQueries(['userProfile']);
      toast.success(newStatus === 'available' ? 'סטטוס שונה לזמין' : 'סטטוס שונה ללא זמין');
    },
  });

  const handleToggle = () => {
    const newStatus = isAvailable ? 'offline' : 'available';
    toggleMutation.mutate(newStatus);
  };

  return (
    <div className="flex items-center gap-3 p-4 bg-white rounded-xl border">
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold">סטטוס זמינות</span>
          <Badge variant={isAvailable ? "default" : "secondary"} className={isAvailable ? "bg-green-500" : ""}>
            {isAvailable ? '🟢 זמין' : '⚫ לא זמין'}
          </Badge>
        </div>
        <p className="text-sm text-gray-500">
          {isAvailable ? 'אתה מקבל התראות על עבודות חדשות' : 'לא תקבל התראות כרגע'}
        </p>
      </div>
      <Switch
        checked={isAvailable}
        onCheckedChange={handleToggle}
        disabled={toggleMutation.isPending}
      />
    </div>
  );
}