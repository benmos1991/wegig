import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Shield } from 'lucide-react';
import { toast } from 'sonner';

export default function EmergencyReportButton({ jobId, reportedUserId, className }) {
  const [showDialog, setShowDialog] = useState(false);

  const reportMutation = useMutation({
    mutationFn: async () => {
      return base44.functions.invoke('reportUser', {
        job_id: jobId,
        reported_user_id: reportedUserId,
        reason: 'emergency'
      });
    },
    onSuccess: () => {
      toast.success('הדיווח נשלח למערכת');
      setShowDialog(false);
    },
    onError: () => {
      toast.error('שגיאה בשליחת הדיווח');
    },
  });

  return (
    <>
      <Button
        variant="destructive"
        size="sm"
        onClick={() => setShowDialog(true)}
        className={className}
      >
        <AlertTriangle className="w-4 h-4 ml-2" />
        דווח על בעיה
      </Button>

      <AlertDialog open={showDialog} onOpenChange={setShowDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-red-600" />
              דיווח חירום
            </AlertDialogTitle>
            <AlertDialogDescription>
              האם אתה בטוח שברצונך לדווח על משתמש זה? 
              <br />
              <br />
              הדיווח יישלח למערכת ויטופל בהקדם. במקרה חירום התקשר למשטרה: 100
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => reportMutation.mutate()}
              className="bg-red-600 hover:bg-red-700"
              disabled={reportMutation.isPending}
            >
              שלח דיווח
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}