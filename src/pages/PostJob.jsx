import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Camera,
  MapPin,
  DollarSign,
  Loader2,
  ChevronLeft,
  Info,
  Upload,
  X,
  Lightbulb,
  AlertCircle,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';


const categories = [
  { id: 'cleaning', name: 'ניקיון', icon: '🧹', description: 'ניקיון בית, משרד או רכב' },
  { id: 'assembly', name: 'הרכבה', icon: '🔧', description: 'הרכבת רהיטים ומוצרים' },
  { id: 'delivery', name: 'שליחויות', icon: '📦', description: 'משלוחים והובלות קטנות' },
  { id: 'hanging', name: 'תלייה', icon: '🖼️', description: 'תליית תמונות, מדפים וכו\'' },
  { id: 'tutoring', name: 'עזרה בלימודים', icon: '📚', description: 'שיעורים פרטיים ועזרה בשיעורי בית' },
  { id: 'errands', name: 'תור לדואר', icon: '📮', description: 'תורים, מסירת מסמכים וכו\'' },
  { id: 'rides', name: 'טרמפים', icon: '🚗', description: 'נסיעות ותחבורה' },
  { id: 'babysitting', name: 'בייביסיטר', icon: '👶', description: 'שמירה על ילדים' },
  { id: 'dog_walking', name: 'דוגווקר', icon: '🐕', description: 'טיול וטיפול בכלבים' },
  { id: 'other', name: 'אחר', icon: '⚡', description: 'משימות שונות' },
];

const equipmentOptions = [
  { id: 'car', name: 'רכב', icon: '🚗' },
  { id: 'drill', name: 'מקדחה', icon: '🔧' },
  { id: 'ladder', name: 'סולם', icon: '🪜' },
  { id: 'tools', name: 'ארגז כלים', icon: '🧰' },
  { id: 'cleaning_supplies', name: 'ציוד ניקיון', icon: '🧽' },
];

const categoryExamples = {
  cleaning: 'ניקיון דירה - מטבח וחדרי אמבטיה',
  assembly: 'הרכבת ארון איקאה',
  delivery: 'משלוח מהחנות ל-בית',
  hanging: 'תליית מראה בחדר שינה',
  tutoring: 'שיעור פרטי במתמטיקה',
  errands: 'ביצוע עבודות ממשלתיות',
  rides: 'נסיעה לתחנת הרכבת',
  babysitting: 'שמירה על ילדים בערב',
  dog_walking: 'הליכה עם הכלב לפארק',
  other: 'משימה חד-פעמית שונה'
};

export default function PostJobPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // Get category from URL if provided
  const urlParams = new URLSearchParams(window.location.search);
  const categoryFromUrl = urlParams.get('category');
  
  const [step, setStep] = useState(categoryFromUrl ? 2 : 1);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    additional_notes: '',
    category: categoryFromUrl || '',
    price: '',
    is_urgent: false,
    media_urls: [],
    location: {
      address: '',
      city: '',
      lat: null,
      lng: null
    },
    required_equipment: []
  });
  const [isUploading, setIsUploading] = useState(false);
  const [priceSuggestion, setPriceSuggestion] = useState(null);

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



  // Check KYC status
  React.useEffect(() => {
    if (profile && profile.kyc_status !== 'verified') {
      toast.error('עליך לעבור אימות זהות כדי לפרסם עבודה');
      setTimeout(() => navigate(createPageUrl('KYC')), 1500);
      return;
    }
  }, [profile, navigate]);



  // Fetch average price for category
  useEffect(() => {
    const fetchPriceSuggestion = async () => {
      if (!formData.category || !formData.location.city) return;
      
      try {
        const prices = await base44.entities.PriceHistory.filter({
          category: formData.category,
          city: formData.location.city
        }, '-created_date', 20);
        
        if (prices.length > 0) {
          const avg = prices.reduce((sum, p) => sum + p.price, 0) / prices.length;
          setPriceSuggestion(Math.round(avg));
        }
      } catch (error) {
        console.error('Error fetching price suggestion:', error);
      }
    };

    fetchPriceSuggestion();
  }, [formData.category, formData.location.city]);

  const createJobMutation = useMutation({
    mutationFn: async (data) => {
      const basePrice = parseFloat(data.price);
      const urgentFee = data.is_urgent ? Math.round(basePrice * 0.2) : 0;
      const job = await base44.entities.Job.create({
        ...data,
        requester_id: user.id,
        status: 'open',
        price: basePrice,
        urgent_fee: urgentFee
      });
      
      // Save to price history
      if (data.location.city) {
        await base44.entities.PriceHistory.create({
          category: data.category,
          city: data.location.city,
          price: parseFloat(data.price),
          job_id: job.id
        });
      }
      
      return job;
    },
    onSuccess: (job) => {
      toast.success('העבודה פורסמה בהצלחה! 🎉');
      // Invalidate before navigation to ensure fresh data loads
      queryClient.invalidateQueries(['jobs']);
      queryClient.invalidateQueries(['job', job.id]);
      // Navigate after a small delay to let queries invalidate
      setTimeout(() => {
        navigate(createPageUrl(`JobDetails?id=${job.id}`));
      }, 300);
    },
    onError: (error) => {
      toast.error('שגיאה בפרסום העבודה. נסה שוב.');
    },
  });

  const handleMediaUpload = async (e) => {
    const files = Array.from(e.target.files).slice(0, 3 - formData.media_urls.length);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadPromises = files.map(file => 
        base44.integrations.Core.UploadFile({ file })
      );
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);
      setFormData(prev => ({
        ...prev,
        media_urls: [...prev.media_urls, ...urls]
      }));
      toast.success('התמונות הועלו בהצלחה');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('שגיאה בהעלאת התמונות');
    }
    setIsUploading(false);
  };

  const removeMedia = (index) => {
    setFormData(prev => ({
      ...prev,
      media_urls: prev.media_urls.filter((_, i) => i !== index)
    }));
  };

  const toggleEquipment = (equipId) => {
    setFormData(prev => ({
      ...prev,
      required_equipment: prev.required_equipment.includes(equipId)
        ? prev.required_equipment.filter(e => e !== equipId)
        : [...prev.required_equipment, equipId]
    }));
  };

  const handleLocationSearch = async () => {
    if (navigator.geolocation) {
      toast.loading('מזהה מיקום...');
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          try {
            // Use backend function for reverse geocoding
            const { data } = await base44.functions.invoke('reverseGeocode', {
              lat: latitude,
              lng: longitude
            });
            
            setFormData(prev => ({
              ...prev,
              location: {
                lat: latitude,
                lng: longitude,
                address: data.address,
                city: data.city
              }
            }));
            toast.dismiss();
            toast.success('המיקום זוהה בהצלחה');
          } catch (error) {
            console.error('Geocoding error:', error);
            // Fallback - just set coordinates
            setFormData(prev => ({
              ...prev,
              location: {
                ...prev.location,
                lat: latitude,
                lng: longitude
              }
            }));
            toast.dismiss();
            toast.success('המיקום נשמר');
          }
        },
        (error) => {
          console.error('Location error:', error);
          toast.dismiss();
          toast.error('לא הצלחנו לקבל את המיקום שלך');
        }
      );
    } else {
      toast.error('הדפדפן לא תומך בגישה למיקום');
    }
  };

  const handleLocationBlur = async () => {
    // Auto-geocode when user leaves city or address field
    if ((formData.location.city || formData.location.address) && !formData.location.lat) {
      try {
        const { data } = await base44.functions.invoke('geocodeAddress', {
          address: formData.location.address,
          city: formData.location.city
        });
        
        setFormData(prev => ({
          ...prev,
          location: {
            ...prev.location,
            lat: data.lat,
            lng: data.lng,
            city: data.city,
            address: data.address
          }
        }));
        toast.success('קואורדינטות אומתו בעזרת Google Maps');
      } catch (error) {
        console.error('Geocoding error:', error);
        // Continue without geocoding - user can still proceed
      }
    }
  };

  const canProceed = () => {
    if (step === 1) return formData.category;
    if (step === 2) return formData.title && formData.description;
    if (step === 3) return formData.location.address && formData.location.city;
    if (step === 4) return formData.price && parseFloat(formData.price) > 0;
    return true;
  };

  const handleNextStep = () => {
    setStep(step + 1);
  };

  const priceIsTooLow = priceSuggestion && formData.price && 
    parseFloat(formData.price) < priceSuggestion * 0.8;

  return (
    <div className="min-h-screen bg-gray-50 pb-32 md:pb-24">
      {/* Header */}
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-gray-900">פרסום עבודה חדשה</h1>
          {/* Progress */}
          <div className="flex gap-2 mt-4">
            {[1, 2, 3, 4, 5].map((s) => (
              <div
                key={s}
                className={`h-1 flex-1 rounded-full transition-all ${
                  s <= step ? 'bg-gradient-to-r from-[#004080] to-[#88D64C]' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <AnimatePresence mode="wait">
          {/* Step 1: Category */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
            >
              <h2 className="text-base md:text-lg font-semibold mb-3 md:mb-4">באיזו קטגוריה העבודה?</h2>
              <div className="grid grid-cols-2 gap-2 md:gap-3">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setFormData(prev => ({ ...prev, category: cat.id }))}
                    className={`p-3 md:p-4 rounded-xl border-2 transition-all text-right ${
                      formData.category === cat.id
                        ? 'border-[#7CC546] bg-[#7CC546]/5'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <span className="text-2xl md:text-3xl block mb-1 md:mb-2">{cat.icon}</span>
                    <span className="font-semibold text-sm md:text-base text-gray-900 block">{cat.name}</span>
                    <span className="text-xs text-gray-500 line-clamp-1">{cat.description}</span>
                  </button>
                ))}
              </div>

              {/* Continue Button for Step 1 */}
              <div className="mt-6">
                <Button
                  onClick={handleNextStep}
                  disabled={!canProceed()}
                  className="w-full h-12 text-base bg-gradient-to-r from-[#004080] to-[#88D64C] hover:shadow-lg transition-all"
                >
                  המשך
                  <ChevronLeft className="w-5 h-5 mr-2" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Details */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="space-y-6"
            >
              <div>
                <Label className="text-gray-700 mb-2 block">סוג העבודה</Label>
                <Input
                  placeholder={`לדוגמה: ${categoryExamples[formData.category]}`}
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="h-12"
                />
              </div>

              <div>
                <Label className="text-gray-700 mb-2 block">תיאור מפורט</Label>
                <Textarea
                  placeholder="תאר את העבודה בפירוט: מה צריך לעשות, כמה זמן צפוי לקחת, האם יש דרישות מיוחדות..."
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="min-h-[150px]"
                />
              </div>

              {/* Media Upload */}
              <div>
                <Label className="text-gray-700 mb-2 block">תמונות (עד 3)</Label>
                <div className="flex gap-3 flex-wrap">
                  {formData.media_urls.map((url, i) => (
                    <div key={i} className="relative w-24 h-24 rounded-xl overflow-hidden">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <button
                        onClick={() => removeMedia(i)}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  
                  {formData.media_urls.length < 3 && (
                    <label className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-xl flex items-center justify-center cursor-pointer hover:border-[#7CC546] transition-colors">
                      {isUploading ? (
                        <Loader2 className="w-6 h-6 animate-spin text-[#7CC546]" />
                      ) : (
                        <Camera className="w-6 h-6 text-gray-400" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleMediaUpload}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Required Equipment */}
              <div>
               <Label className="text-gray-700 mb-2 block">ציוד נדרש (אופציונלי)</Label>
               <div className="flex flex-wrap gap-2">
                 {equipmentOptions.map((eq) => (
                   <button
                     key={eq.id}
                     onClick={() => toggleEquipment(eq.id)}
                     className={`px-4 py-2 rounded-full border transition-all flex items-center gap-2 ${
                       formData.required_equipment.includes(eq.id)
                         ? 'border-[#7CC546] bg-[#7CC546]/10 text-[#7CC546]'
                         : 'border-gray-300 text-gray-600'
                     }`}
                   >
                     <span>{eq.icon}</span>
                     <span className="text-sm">{eq.name}</span>
                   </button>
                 ))}
               </div>
              </div>

              <div>
               <Label className="text-gray-700 mb-2 block">פרטים נוספים (אופציונלי)</Label>
               <Textarea
                 placeholder="הוסף הערות או דרישות נוספות..."
                 value={formData.additional_notes}
                 onChange={(e) => setFormData(prev => ({ ...prev, additional_notes: e.target.value }))}
                 className="min-h-[100px]"
               />
              </div>
              </motion.div>
              )}

          {/* Step 3: Location */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="space-y-6"
            >
              <h2 className="text-lg font-semibold">איפה העבודה?</h2>

              <div>
                <Label className="text-gray-700 mb-2 block">עיר</Label>
                <Input
                  placeholder="לדוגמה: תל אביב"
                  value={formData.location.city}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    location: { ...prev.location, city: e.target.value }
                  }))}
                  onBlur={handleLocationBlur}
                  className="h-12"
                />
              </div>

              <div>
                <Label className="text-gray-700 mb-2 block">כתובת מלאה</Label>
                <div className="relative">
                  <Input
                    placeholder="רחוב, מספר בית"
                    value={formData.location.address}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      location: { ...prev.location, address: e.target.value }
                    }))}
                    onBlur={handleLocationBlur}
                    className="h-12 pr-10"
                  />
                  <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                </div>
              </div>

              <Button
                variant="outline"
                onClick={handleLocationSearch}
                className="w-full h-12"
              >
                <MapPin className="w-5 h-5 ml-2" />
                השתמש במיקום הנוכחי
              </Button>
            </motion.div>
          )}

          {/* Step 4: Price */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="space-y-6"
            >
              <h2 className="text-lg font-semibold">כמה אתה מציע לשלם?</h2>

              <div>
                <Label className="text-gray-700 mb-2 block">מחיר בש"ח</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    className="h-14 text-2xl font-bold pr-12 text-center"
                    dir="ltr"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">₪</span>
                </div>
              </div>

              {/* Urgent Toggle */}
              <Card className="border-2 border-[#FF6B35]/20 bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => setFormData(prev => ({ ...prev, is_urgent: !prev.is_urgent }))}
                      className={`w-12 h-7 rounded-full transition-all relative flex-shrink-0 ${
                        formData.is_urgent ? 'bg-[#FF6B35]' : 'bg-gray-300'
                      }`}
                    >
                      <span className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${
                        formData.is_urgent ? 'left-1' : 'right-1'
                      }`} />
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg">⚡</span>
                        <span className="font-semibold text-gray-900">עבודה דחופה</span>
                      </div>
                      <p className="text-sm text-gray-600">
                        צריך את זה עכשיו? הוסף 20% למחיר ותקבל עדיפות בתוצאות חיפוש
                      </p>
                      {formData.is_urgent && formData.price && (
                        <div className="mt-3 pt-3 border-t border-orange-200 flex items-center justify-between">
                          <span className="text-sm text-gray-600">מחיר בסיסי:</span>
                          <span className="font-medium">₪{formData.price}</span>
                        </div>
                      )}
                      {formData.is_urgent && formData.price && (
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-sm text-gray-600">תוספת דחיפות (20%):</span>
                          <span className="font-medium text-[#FF6B35]">+₪{Math.round(parseFloat(formData.price) * 0.2)}</span>
                        </div>
                      )}
                      {formData.is_urgent && formData.price && (
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-orange-200">
                          <span className="text-sm font-semibold text-gray-900">סה"כ לתשלום:</span>
                          <span className="font-bold text-xl text-[#FF6B35]">₪{parseFloat(formData.price) + Math.round(parseFloat(formData.price) * 0.2)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {priceSuggestion && (
                <Alert className={`border-blue-200 bg-blue-50 ${priceIsTooLow ? 'border-amber-200 bg-amber-50' : ''}`}>
                  <Lightbulb className={`h-4 w-4 ${priceIsTooLow ? 'text-amber-600' : 'text-blue-600'}`} />
                  <AlertDescription className={priceIsTooLow ? 'text-amber-800' : 'text-blue-800'}>
                    {priceIsTooLow ? (
                      <>
                        <strong>המחיר שהוזן נמוך מהממוצע באזור זה.</strong>
                        <br />
                        כדאי להעלות ל-₪{priceSuggestion} כדי למצוא מבצע במהירות.
                      </>
                    ) : (
                      <>המחיר הממוצע לעבודה כזו באזור: <strong>₪{priceSuggestion}</strong></>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              {priceIsTooLow && (
                <Button
                  variant="outline"
                  onClick={() => setFormData(prev => ({ ...prev, price: priceSuggestion.toString() }))}
                  className="w-full border-amber-300 text-amber-700 hover:bg-amber-50"
                >
                  עדכן ל-₪{priceSuggestion}
                </Button>
              )}
            </motion.div>
          )}

          {/* Step 5: Summary */}
          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="space-y-6"
            >
              <h2 className="text-lg font-semibold">סיכום העבודה</h2>

              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start gap-4">
                    <span className="text-4xl">{categories.find(c => c.id === formData.category)?.icon}</span>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{formData.title}</h3>
                      <p className="text-gray-500 text-sm">{formData.description}</p>
                    </div>
                  </div>

                  <div className="border-t pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">קטגוריה</span>
                      <span className="font-medium">{categories.find(c => c.id === formData.category)?.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">מיקום</span>
                      <span className="font-medium">{formData.location.city}, {formData.location.address}</span>
                    </div>
                    {formData.is_urgent && (
                      <div className="flex items-center justify-between bg-orange-50 -mx-6 px-6 py-2">
                        <span className="text-gray-500 flex items-center gap-2">
                          <span>⚡</span>
                          עבודה דחופה
                        </span>
                        <span className="font-semibold text-[#FF6B35]">+₪{Math.round(parseFloat(formData.price) * 0.2)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">{formData.is_urgent ? 'סה"כ' : 'מחיר'}</span>
                      <span className="font-bold text-2xl text-[#003366]">
                        ₪{formData.is_urgent ? parseFloat(formData.price) + Math.round(parseFloat(formData.price) * 0.2) : formData.price}
                      </span>
                    </div>
                  </div>

                  {formData.media_urls.length > 0 && (
                    <div className="border-t pt-4">
                      <span className="text-gray-500 text-sm block mb-2">תמונות</span>
                      <div className="flex gap-2">
                        {formData.media_urls.map((url, i) => (
                          <img key={i} src={url} alt="" className="w-16 h-16 rounded-lg object-cover" />
                        ))}
                      </div>
                    </div>
                  )}

                  {formData.required_equipment.length > 0 && (
                   <div className="border-t pt-4">
                     <span className="text-gray-500 text-sm block mb-2">ציוד נדרש</span>
                     <div className="flex flex-wrap gap-2">
                       {formData.required_equipment.map((eq) => {
                         const equipment = equipmentOptions.find(e => e.id === eq);
                         return (
                           <span key={eq} className="px-3 py-1 bg-gray-100 rounded-full text-sm">
                             {equipment?.icon} {equipment?.name}
                           </span>
                         );
                       })}
                     </div>
                   </div>
                  )}

                  {formData.additional_notes && (
                   <div className="border-t pt-4">
                     <span className="text-gray-500 text-sm block mb-2">פרטים נוספים</span>
                     <p className="text-gray-700 text-sm">{formData.additional_notes}</p>
                   </div>
                  )}
                </CardContent>
              </Card>

              <Alert className="border-green-200 bg-green-50">
                <Check className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  התשלום ייגבה רק לאחר השלמת העבודה
                </AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Navigation - Only for steps 2-5 */}
      {step > 1 && (
        <div className="fixed bottom-16 md:bottom-0 left-0 right-0 bg-white border-t p-3 md:p-4 shadow-2xl z-50 safe-area-bottom">
          <div className="max-w-2xl mx-auto flex gap-2 md:gap-3 pb-safe">
            <Button
              variant="outline"
              onClick={() => setStep(step - 1)}
              className="flex-1 h-11 md:h-12 text-sm md:text-base"
            >
              חזור
            </Button>
            
            {step < 5 ? (
              <Button
                onClick={handleNextStep}
                disabled={!canProceed()}
                className="flex-1 h-11 md:h-12 text-sm md:text-base bg-gradient-to-r from-[#004080] to-[#88D64C] hover:shadow-lg transition-all"
              >
                המשך
                <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 mr-2" />
              </Button>
            ) : (
              <Button
                onClick={() => createJobMutation.mutate(formData)}
                disabled={createJobMutation.isPending}
                className="flex-1 h-11 md:h-12 text-sm md:text-base bg-gradient-to-r from-[#004080] to-[#88D64C] hover:shadow-lg transition-all"
              >
                {createJobMutation.isPending ? (
                  <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" />
                ) : (
                  <>
                    פרסם עבודה
                    <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}