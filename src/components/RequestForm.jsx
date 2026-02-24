import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export default function RequestForm({ jobId, providerId, jobPrice, onRequestSubmitted }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState('');
  const queryClient = useQueryClient();

  const submitMutation = useMutation({
    mutationFn: async () => {
      return base44.entities.Request.create({
        job_id: jobId,
        provider_id: providerId,
        message,
        proposed_price: proposedPrice ? parseFloat(proposedPrice) : undefined,
        estimated_duration: estimatedDuration || undefined
      });
    },
    onSuccess: () => {
      toast.success('הבקשה הוגשה בהצלחה! המזמין יקבל עדכון 📬');
      setMessage('');
      setProposedPrice('');
      setEstimatedDuration('');
      setOpen(false);
      queryClient.invalidateQueries(['requests', jobId]);
      onRequestSubmitted?.();
    },
    onError: () => {
      toast.error('שגיאה בהגשת הבקשה. נסה שוב.');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error('נא הוסף הודעה');
      return;
    }
    submitMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full md:w-auto bg-[#4CAF50] hover:bg-[#45a049]">
          הגש בקשה
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>הגש בקשה לעבודה</DialogTitle>
          <DialogDescription>שתף מדוע אתה מתאים לעבודה הזו</DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">הודעה*</label>
            <Textarea
              placeholder="ספר למזמין מדוע אתה מתאים לעבודה זו, מה הניסיון שלך..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-24"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium mb-2 block">מחיר חלופי (₪)</label>
              <Input
                type="number"
                placeholder={`כברירת מחדל: ${jobPrice}`}
                value={proposedPrice}
                onChange={(e) => setProposedPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">זמן משוער</label>
              <Input
                placeholder="לדוגמה: 2 שעות"
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              ביטול
            </Button>
            <Button type="submit" disabled={submitMutation.isPending} className="flex-1 bg-[#1B5E20]">
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  שולח...
                </>
              ) : (
                'שלח בקשה'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}