import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Shield,
  CreditCard,
  Camera,
  Video,
  Check,
  AlertCircle,
  Loader2,
  ChevronLeft,
  Upload,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

export default function KYCPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [documentType, setDocumentType] = useState(''); // 'id' or 'passport'
  const [documents, setDocuments] = useState({
    id_front: '',
    id_back: '',
    selfie_photo: ''
  });
  const [isUploading, setIsUploading] = useState({});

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

  const updateKYCMutation = useMutation({
    mutationFn: async (data) => {
      console.log('=== Starting KYC submission ===');
      console.log('Documents:', documents);
      console.log('Profile ID:', profile?.id);
      console.log('User ID:', user?.id);
      
      try {
        // Create verification request for admin review
        console.log('Creating verification request...');
        const verificationRequest = await base44.entities.VerificationRequest.create({
          user_id: user.id,
          id_front_url: documents.id_front,
          id_back_url: documents.id_back || documents.id_front,
          selfie_video_url: documents.selfie_photo,
          status: 'submitted',
        });
        console.log('Verification request created:', verificationRequest.id);

        // Update profile with documents
        console.log('Updating profile...');
        await base44.entities.UserProfile.update(profile.id, {
          kyc_documents: documents,
          kyc_status: 'submitted'
        });
        console.log('Profile updated successfully');

        // Create notification
        await base44.entities.Notification.create({
          user_id: user.id,
          type: 'system',
          title: '📝 המסמכים נשלחו לבדיקה',
          body: 'המסמכים שלך נשלחו לאימות ידני. נעדכן אותך בקרוב!',
          data: { status: 'submitted' }
        });

        return { success: true, verified: false };
      } catch (error) {
        console.error('=== KYC submission error ===');
        console.error('Error:', error);
        throw error;
      }
    },
    onSuccess: (result) => {
      console.log('=== KYC submission SUCCESS ===');
      queryClient.invalidateQueries(['userProfile']);
      toast.success('המסמכים נשלחו לבדיקה! 📝');
      setStep(4);
    },
    onError: (error) => {
      console.error('=== KYC mutation ERROR ===');
      console.error('Error:', error);
      console.error('Error response:', error?.response);
      console.error('Error data:', error?.response?.data);
      toast.error(`שגיאה בשליחת המסמכים: ${error?.response?.data?.error || error.message || 'נסה שוב'}`);
    },
  });

  const handleUpload = async (type, file) => {
    setIsUploading(prev => ({ ...prev, [type]: true }));
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setDocuments(prev => ({ ...prev, [type]: file_url }));
      toast.success('הקובץ הועלה בהצלחה');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('שגיאה בהעלאת הקובץ');
    }
    setIsUploading(prev => ({ ...prev, [type]: false }));
  };

  if (profile?.kyc_status === 'verified') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1B5E20] via-[#2E7D32] to-[#4CAF50] flex items-center justify-center p-4">
        <Card className="max-w-md w-full rounded-3xl">
          <CardContent className="p-8 text-center">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="w-12 h-12 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">החשבון מאומת!</h1>
            <p className="text-gray-500 mb-6">אתה מוכן להתחיל להשתמש ב-WeGig</p>
            <Button 
              onClick={() => navigate(createPageUrl('Home'))}
              className="w-full h-12 bg-[#1B5E20] hover:bg-[#1B5E20]/90"
            >
              המשך לאפליקציה
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (profile?.kyc_status === 'submitted') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1B5E20] via-[#2E7D32] to-[#4CAF50] flex items-center justify-center p-4">
        <Card className="max-w-md w-full rounded-3xl">
          <CardContent className="p-8 text-center">
            <div className="w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Clock className="w-12 h-12 text-amber-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">הבקשה בבדיקה</h1>
            <p className="text-gray-500 mb-6">המסמכים שלך נשלחו ונמצאים בתהליך אימות. נעדכן אותך בהקדם.</p>
            <Button 
              variant="outline"
              onClick={() => navigate(createPageUrl('Home'))}
              className="w-full h-12"
            >
              חזור לדף הבית
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1B5E20] via-[#2E7D32] to-[#4CAF50]">
      <div className="max-w-lg mx-auto px-4 py-8">
        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-2 rounded-full transition-all ${
                s === step ? 'w-8 bg-white' : s < step ? 'w-8 bg-white/60' : 'w-8 bg-white/30'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="rounded-3xl shadow-xl">
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-[#1B5E20]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Shield className="w-10 h-10 text-[#1B5E20]" />
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900">אימות זהות</h1>
                  <p className="text-gray-500 mt-2">
                    כדי להבטיח סביבה בטוחה, אנחנו צריכים לאמת את הזהות שלך
                  </p>
                </div>

                <Alert className="mb-6 border-blue-200 bg-blue-50">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800 text-sm">
                    המידע שלך מוצפן ומאובטח ומשמש רק לצורך אימות
                  </AlertDescription>
                </Alert>

                <h3 className="font-semibold mb-4 text-center">בחר סוג מסמך לאימות:</h3>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <button
                    onClick={() => setDocumentType('id')}
                    className={`p-6 rounded-2xl border-2 transition-all ${
                      documentType === 'id'
                        ? 'border-[#1B5E20] bg-[#1B5E20]/5 shadow-md'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <CreditCard className="w-12 h-12 mx-auto mb-3 text-[#1B5E20]" />
                    <span className="font-semibold block text-center">תעודת זהות</span>
                    <span className="text-xs text-gray-500 block text-center mt-1">ת.ז. ישראלית</span>
                  </button>
                  <button
                    onClick={() => setDocumentType('passport')}
                    className={`p-6 rounded-2xl border-2 transition-all ${
                      documentType === 'passport'
                        ? 'border-[#1B5E20] bg-[#1B5E20]/5 shadow-md'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <CreditCard className="w-12 h-12 mx-auto mb-3 text-[#1B5E20]" />
                    <span className="font-semibold block text-center">דרכון</span>
                    <span className="text-xs text-gray-500 block text-center mt-1">זר או ישראלי</span>
                  </button>
                </div>

                {documentType && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl">
                      <CreditCard className="w-8 h-8 text-[#1B5E20] flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold">{documentType === 'id' ? 'תעודת זהות' : 'דרכון'}</h3>
                        <p className="text-sm text-gray-500">
                          {documentType === 'id' ? 'צילום של צד קדמי ואחורי' : 'צילום של דף הפרטים'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl">
                      <Camera className="w-8 h-8 text-[#1B5E20] flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold">צילום סלפי</h3>
                        <p className="text-sm text-gray-500">תמונה ברורה של הפנים שלך</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="rounded-3xl shadow-xl">
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-[#1B5E20]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CreditCard className="w-10 h-10 text-[#1B5E20]" />
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {documentType === 'id' ? 'תעודת זהות' : 'דרכון'}
                  </h1>
                  <p className="text-gray-500 mt-2">
                    {documentType === 'id' 
                      ? 'צלם את שני הצדדים של תעודת הזהות' 
                      : 'צלם את דף הפרטים של הדרכון'}
                  </p>
                </div>

                <Alert className="mb-6 border-amber-200 bg-amber-50">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <AlertDescription className="text-amber-800 text-sm">
                    ודא שהמסמך נראה בבירור וכל הפרטים קריאים
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  {/* Front/Main Page */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {documentType === 'id' ? 'צד קדמי' : 'דף פרטים'}
                    </label>
                    <label className={`block border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                      documents.id_front ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-[#1B5E20]'
                    }`}>
                      {isUploading.id_front ? (
                        <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#1B5E20]" />
                      ) : documents.id_front ? (
                        <div>
                          <img src={documents.id_front} alt="Document" className="max-h-40 mx-auto rounded-lg mb-2" />
                          <div className="flex items-center justify-center gap-2 text-green-600">
                            <Check className="w-6 h-6" />
                            <span>הועלה בהצלחה</span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <Camera className="w-10 h-10 mx-auto text-gray-400 mb-2" />
                          <span className="text-gray-600 block mb-1">צלם או העלה תמונה</span>
                          <span className="text-xs text-gray-400">ודא תאורה טובה ופרטים ברורים</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => handleUpload('id_front', e.target.files[0])}
                      />
                    </label>
                  </div>

                  {/* Back ID (only for ID cards) */}
                  {documentType === 'id' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        צד אחורי
                      </label>
                      <label className={`block border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                        documents.id_back ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-[#1B5E20]'
                      }`}>
                        {isUploading.id_back ? (
                          <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#1B5E20]" />
                        ) : documents.id_back ? (
                          <div>
                            <img src={documents.id_back} alt="Document back" className="max-h-40 mx-auto rounded-lg mb-2" />
                            <div className="flex items-center justify-center gap-2 text-green-600">
                              <Check className="w-6 h-6" />
                              <span>הועלה בהצלחה</span>
                            </div>
                          </div>
                        ) : (
                          <>
                            <Camera className="w-10 h-10 mx-auto text-gray-400 mb-2" />
                            <span className="text-gray-600 block mb-1">צלם או העלה תמונה</span>
                            <span className="text-xs text-gray-400">ודא תאורה טובה ופרטים ברורים</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="hidden"
                          onChange={(e) => handleUpload('id_back', e.target.files[0])}
                        />
                      </label>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="rounded-3xl shadow-xl">
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-[#FF6D00]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Camera className="w-10 h-10 text-[#FF6D00]" />
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900">צילום סלפי</h1>
                  <p className="text-gray-500 mt-2">צלם תמונת סלפי ברורה לאימות זהות</p>
                </div>

                <Alert className="mb-6 border-amber-200 bg-amber-50">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <AlertDescription className="text-amber-800 text-sm">
                    <strong>טיפים לתמונה טובה:</strong>
                    <ul className="list-disc list-inside mt-1 space-y-1">
                      <li>הפנים שלך צריכות להיות מוארות היטב</li>
                      <li>הסר משקפיים או כובע</li>
                      <li>הבט ישירות למצלמה</li>
                      <li>רקע חד ונקי</li>
                    </ul>
                  </AlertDescription>
                </Alert>

                <label className={`block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  documents.selfie_photo ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-[#FF6D00]'
                }`}>
                  {isUploading.selfie_photo ? (
                    <Loader2 className="w-12 h-12 mx-auto animate-spin text-[#FF6D00]" />
                  ) : documents.selfie_photo ? (
                    <div>
                      <img src={documents.selfie_photo} alt="Selfie" className="max-h-48 mx-auto rounded-full mb-3 border-4 border-green-500" />
                      <div className="flex items-center justify-center gap-2 text-green-600">
                        <Check className="w-8 h-8" />
                        <span className="text-lg">התמונה הועלתה בהצלחה</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Camera className="w-16 h-16 mx-auto text-gray-400 mb-3" />
                      <span className="text-gray-600 block text-lg mb-2">צלם סלפי</span>
                      <span className="text-sm text-gray-400">או העלה תמונה קיימת</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    className="hidden"
                    onChange={(e) => handleUpload('selfie_photo', e.target.files[0])}
                  />
                </label>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="rounded-3xl shadow-xl">
              <CardContent className="p-8 text-center">
                <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Check className="w-12 h-12 text-green-600" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">המסמכים נשלחו!</h1>
                <p className="text-gray-500 mb-6">
                  אנחנו בודקים את המסמכים שלך. האימות יושלם תוך 24-48 שעות.
                </p>
                <Button 
                  onClick={() => navigate(createPageUrl('Home'))}
                  className="w-full h-12 bg-[#1B5E20] hover:bg-[#1B5E20]/90"
                >
                  המשך לאפליקציה
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Navigation */}
        {step < 4 && (
          <div className="flex gap-3 mt-6">
            {step > 1 && (
              <Button
                variant="outline"
                onClick={() => setStep(step - 1)}
                className="flex-1 h-14 bg-white/10 border-white/30 text-white hover:bg-white/20"
              >
                חזור
              </Button>
            )}
            
            {step === 1 ? (
              <Button
                onClick={() => setStep(2)}
                disabled={!documentType}
                className="flex-1 h-14 bg-white text-[#1B5E20] hover:bg-white/90"
              >
                בואו נתחיל
                <ChevronLeft className="w-5 h-5 mr-2" />
              </Button>
            ) : step === 2 ? (
              <Button
                onClick={() => setStep(3)}
                disabled={!documents.id_front || (documentType === 'id' && !documents.id_back)}
                className="flex-1 h-14 bg-white text-[#1B5E20] hover:bg-white/90"
              >
                המשך
                <ChevronLeft className="w-5 h-5 mr-2" />
              </Button>
            ) : (
              <Button
                onClick={() => updateKYCMutation.mutate()}
                disabled={!documents.selfie_photo || updateKYCMutation.isPending}
                className="flex-1 h-14 bg-[#FF6D00] hover:bg-[#FF9E40] text-white"
              >
                {updateKYCMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    שלח לאימות
                    <ChevronLeft className="w-5 h-5 mr-2" />
                  </>
                )}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}