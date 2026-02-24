import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Calendar,
  Download,
  ChevronLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

const transactionTypeNames = {
  job_payment: 'תשלום עבודה',
  commission: 'עמלה',
  withdrawal: 'משיכה',
  subscription: 'מנוי PRO',
  cancellation_fee: 'דמי ביטול',
  refund: 'החזר כספי'
};

const transactionTypeIcons = {
  job_payment: <TrendingUp className="w-4 h-4 text-green-600" />,
  commission: <TrendingDown className="w-4 h-4 text-red-600" />,
  withdrawal: <Download className="w-4 h-4 text-blue-600" />,
  subscription: <TrendingDown className="w-4 h-4 text-purple-600" />,
  cancellation_fee: <TrendingDown className="w-4 h-4 text-orange-600" />,
  refund: <TrendingUp className="w-4 h-4 text-green-600" />
};

const payoutStatusNames = {
  not_requested: 'לא התבקש',
  pending: 'ממתין',
  processing: 'בטיפול',
  completed: 'הושלם',
  failed: 'נכשל'
};

const payoutStatusColors = {
  not_requested: 'bg-gray-100 text-gray-700',
  pending: 'bg-yellow-100 text-yellow-700',
  processing: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700'
};

export default function WalletPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [withdrawalDialog, setWithdrawalDialog] = useState(false);
  const [withdrawalAmount, setWithdrawalAmount] = useState('');

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: user.id });
      return profiles[0] || null;
    },
    enabled: !!user?.id,
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return base44.entities.Transaction.filter({ user_id: user.id }, '-created_date');
    },
    enabled: !!user?.id,
  });

  const requestWithdrawalMutation = useMutation({
    mutationFn: async (amount) => {
      const transaction = await base44.entities.Transaction.create({
        user_id: user.id,
        type: 'withdrawal',
        amount: -amount,
        net_amount: -amount,
        status: 'pending',
        description: `בקשת משיכה של ${amount} ₪`,
        payout_status: 'pending'
      });

      await base44.entities.UserProfile.update(profile.id, {
        wallet_balance: profile.wallet_balance - amount
      });

      return transaction;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile', user?.id]);
      queryClient.invalidateQueries(['transactions', user?.id]);
      toast.success('בקשת המשיכה נשלחה בהצלחה');
      setWithdrawalDialog(false);
      setWithdrawalAmount('');
    },
    onError: () => {
      toast.error('שגיאה בשליחת בקשת המשיכה');
    }
  });

  const handleWithdrawal = () => {
    const amount = Number(withdrawalAmount);
    if (!amount || amount <= 0) {
      toast.error('נא להזין סכום תקין');
      return;
    }
    if (amount > profile?.wallet_balance) {
      toast.error('יתרה לא מספיקה');
      return;
    }
    if (amount < 50) {
      toast.error('סכום מינימלי למשיכה: 50 ₪');
      return;
    }
    requestWithdrawalMutation.mutate(amount);
  };

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B5E20]" />
      </div>
    );
  }

  const availableBalance = profile?.wallet_balance || 0;
  const totalEarned = profile?.total_earned || 0;
  const pendingWithdrawals = transactions.filter(t => 
    t.type === 'withdrawal' && t.payout_status === 'pending'
  ).reduce((sum, t) => sum + Math.abs(t.amount), 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 -mr-2">
              <ChevronLeft className="w-6 h-6 rotate-180" />
            </button>
            <div>
              <h1 className="text-xl font-bold">הארנק שלי</h1>
              <p className="text-sm text-gray-500">ניהול כספים ומשיכות</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Balance Card */}
        <Card className="bg-gradient-to-br from-[#1B5E20] to-[#0D3D12] text-white">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-5 h-5" />
              <p className="text-sm opacity-90">יתרה זמינה</p>
            </div>
            <p className="text-4xl font-bold mb-4">₪{availableBalance.toFixed(2)}</p>
            
            {profile?.bank_details?.account_number ? (
              <Button
                onClick={() => setWithdrawalDialog(true)}
                disabled={availableBalance < 50}
                className="w-full bg-white text-[#1B5E20] hover:bg-gray-100"
              >
                <Download className="w-4 h-4 ml-2" />
                משוך כסף
              </Button>
            ) : (
              <Button
                onClick={() => navigate(createPageUrl('Profile'))}
                className="w-full bg-white/20 hover:bg-white/30 text-white"
              >
                <AlertCircle className="w-4 h-4 ml-2" />
                הוסף פרטי בנק למשיכת כספים
              </Button>
            )}
            
            {availableBalance < 50 && availableBalance > 0 && (
              <p className="text-xs text-white/70 mt-2 text-center">
                סכום מינימלי למשיכה: 50 ₪
              </p>
            )}
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-gray-600 mb-1">סה"כ הרווחת</p>
              <p className="text-2xl font-bold text-[#1B5E20]">₪{totalEarned.toFixed(2)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-gray-600 mb-1">משיכות ממתינות</p>
              <p className="text-2xl font-bold text-orange-600">₪{pendingWithdrawals.toFixed(2)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Transactions */}
        <Card>
          <CardHeader>
            <CardTitle>היסטוריית תנועות</CardTitle>
          </CardHeader>
          <CardContent>
            {transactionsLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Wallet className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>אין תנועות עדיין</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      {transactionTypeIcons[transaction.type]}
                      <div className="flex-1">
                        <p className="font-medium text-sm">
                          {transactionTypeNames[transaction.type]}
                        </p>
                        {transaction.description && (
                          <p className="text-xs text-gray-500">{transaction.description}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-xs text-gray-400">
                            {format(new Date(transaction.created_date), 'dd MMM yyyy, HH:mm', { locale: he })}
                          </p>
                          {transaction.type === 'withdrawal' && (
                            <Badge className={payoutStatusColors[transaction.payout_status]}>
                              {payoutStatusNames[transaction.payout_status]}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <p className={`font-bold text-lg ${
                      transaction.amount > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.amount > 0 ? '+' : ''}₪{Math.abs(transaction.amount).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Withdrawal Dialog */}
      <Dialog open={withdrawalDialog} onOpenChange={setWithdrawalDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>משיכת כסף</DialogTitle>
            <DialogDescription>
              המערכת תעביר את הכסף לחשבון הבנק שלך תוך 3-5 ימי עסקים
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>סכום למשיכה (₪)</Label>
              <Input
                type="number"
                placeholder="הזן סכום"
                value={withdrawalAmount}
                onChange={(e) => setWithdrawalAmount(e.target.value)}
                className="text-lg"
              />
              <p className="text-xs text-gray-500 mt-1">
                יתרה זמינה: ₪{availableBalance.toFixed(2)}
              </p>
            </div>

            {profile?.bank_details && (
              <div className="bg-gray-50 p-3 rounded-lg text-sm">
                <p className="font-semibold mb-1">פרטי חשבון הבנק</p>
                <p className="text-gray-600">
                  {profile.bank_details.bank_name} - סניף {profile.bank_details.branch}
                </p>
                <p className="text-gray-600">
                  חשבון: {profile.bank_details.account_number}
                </p>
              </div>
            )}

            <Button
              onClick={handleWithdrawal}
              disabled={requestWithdrawalMutation.isPending}
              className="w-full bg-[#1B5E20] hover:bg-[#1B5E20]/90"
            >
              {requestWithdrawalMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>אשר משיכה</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}