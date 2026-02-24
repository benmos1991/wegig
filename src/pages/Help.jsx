import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Send,
  CheckCircle,
  Loader2,
  HelpCircle,
  DollarSign,
  Shield,
  Briefcase,
  Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const faqCategories = [
  {
    icon: HelpCircle,
    title: 'שימוש באפליקציה',
    color: 'text-blue-600',
    questions: [
      {
        q: 'איך אני מתחיל להשתמש באפליקציה?',
        a: 'לאחר ההרשמה, תצטרך להשלים תהליך אימות KYC (זיהוי) על ידי העלאת תעודת זהות וצילום וידאו. לאחר האימות, תוכל לפרסם עבודות או להציע שירותים.'
      },
      {
        q: 'איך אני מוצא עבודות?',
        a: 'לחץ על "חיפוש עבודות" בתפריט הראשי, שם תוכל לסנן לפי קטגוריה, מיקום, מחיר ולהציג את התוצאות במפה או ברשימה.'
      },
      {
        q: 'מה קורה אחרי שלוקחים עבודה?',
        a: 'לאחר לקיחת העבודה, תוכל לשוחח עם המזמין, לעדכן על היציאה לדרך וההגעה למקום. בסיום העבודה, המזמין יאשר סיום והתשלום יועבר לארנק שלך.'
      }
    ]
  },
  {
    icon: DollarSign,
    title: 'תשלומים וכספים',
    color: 'text-green-600',
    questions: [
      {
        q: 'איך עובד התשלום?',
        a: 'התשלום מועבר לארנק הדיגיטלי שלך לאחר שהמזמין אישר סיום העבודה. המערכת גובה עמלה של 15% (חברי PRO משלמים 0%).'
      },
      {
        q: 'איך אני מושך כסף מהארנק?',
        a: 'בעמוד הארנק, לחץ על "משוך כסף" והכנס את פרטי החשבון הבנקאי שלך. המשיכה תבוצע תוך 3-5 ימי עסקים.'
      },
      {
        q: 'מה זה חבילת PRO?',
        a: 'חבילת PRO עולה ₪59 לחודש ומציעה: עמלה 0%, עדיפות בהתראות על עבודות חדשות, תג PRO בפרופיל, ותמיכה מועדפת.'
      }
    ]
  },
  {
    icon: Shield,
    title: 'אימות וביטחון',
    color: 'text-purple-600',
    questions: [
      {
        q: 'למה צריך לעבור אימות KYC?',
        a: 'אימות KYC מבטיח את הבטיחות והאמינות של המשתמשים במערכת. זה מגן עליך ועל המזמינים מפני הונאות ומבטיח סביבת עבודה בטוחה.'
      },
      {
        q: 'האם הנתונים שלי מאובטחים?',
        a: 'כן! אנחנו משתמשים בהצפנה מתקדמת ושומרים על המידע האישי שלך בהתאם לתקני אבטחה הגבוהים ביותר.'
      },
      {
        q: 'מה קורה אם מישהו לא מגיע לעבודה?',
        a: 'אם מבצע ביטל לאחר שיצא לדרך, הוא משלם פיצוי של ₪40 למזמין. המזמין יכול גם לדרג את המבצע בהתאם.'
      }
    ]
  },
  {
    icon: Star,
    title: 'דירוגים וביקורות',
    color: 'text-yellow-600',
    questions: [
      {
        q: 'איך עובדת מערכת הדירוגים?',
        a: 'לאחר סיום עבודה, המזמין יכול לדרג את המבצע בארבעה קטגוריות: דירוג כללי, עמידה בזמנים, איכות העבודה ותקשורת. הדירוגים מוצגים בפרופיל.'
      },
      {
        q: 'האם אני יכול לראות את הביקורות שלי?',
        a: 'כן! בעמוד הפרופיל שלך, לחץ על "צפה בביקורות" כדי לראות את כל הדירוגים והביקורות שקיבלת.'
      },
      {
        q: 'האם אני יכול למחוק ביקורת שלילית?',
        a: 'לא ניתן למחוק ביקורות, אבל אם יש בעיה אמיתית, ניתן לפנות לתמיכה והצוות שלנו יבדוק את המקרה.'
      }
    ]
  }
];

const supportCategories = [
  { value: 'technical', label: 'בעיה טכנית' },
  { value: 'payment', label: 'בעיה בתשלום' },
  { value: 'account', label: 'בעיה בחשבון' },
  { value: 'job_issue', label: 'בעיה בעבודה' },
  { value: 'other', label: 'אחר' }
];

export default function HelpPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);
  const [expandedQuestion, setExpandedQuestion] = useState(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    category: '',
    message: ''
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const createTicketMutation = useMutation({
    mutationFn: async (ticketData) => {
      return base44.entities.SupportTicket.create({
        user_id: user.id,
        ...ticketData
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['supportTickets']);
      setFormData({ subject: '', category: '', message: '' });
      setShowContactForm(false);
      toast.success('הפנייה נשלחה בהצלחה! 🎉');
    },
    onError: () => {
      toast.error('שגיאה בשליחת הפנייה. נסה שוב.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.subject || !formData.category || !formData.message) return;
    createTicketMutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#1B5E20] to-[#4CAF50] text-white">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <button onClick={() => navigate(-1)} className="p-2 -mr-2 mb-4">
            <ChevronLeft className="w-6 h-6 rotate-180" />
          </button>
          <h1 className="text-3xl font-bold mb-2">מרכז תמיכה</h1>
          <p className="text-white/80">אנחנו כאן לעזור לך</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Contact Support Button */}
        <Card className="border-[#1B5E20] bg-gradient-to-br from-white to-green-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#1B5E20]/10 rounded-full flex items-center justify-center">
                  <MessageCircle className="w-6 h-6 text-[#1B5E20]" />
                </div>
                <div>
                  <p className="font-semibold text-lg">צריך עזרה נוספת?</p>
                  <p className="text-sm text-gray-600">צור קשר עם צוות התמיכה</p>
                </div>
              </div>
              <Button
                onClick={() => setShowContactForm(!showContactForm)}
                className="bg-[#1B5E20]"
              >
                {showContactForm ? 'סגור' : 'פנה אלינו'}
              </Button>
            </div>

            <AnimatePresence>
              {showContactForm && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4 pt-6 border-t">
                    <div>
                      <Label className="mb-2 block">נושא</Label>
                      <Input
                        placeholder="מה הבעיה או השאלה שלך?"
                        value={formData.subject}
                        onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                        required
                      />
                    </div>

                    <div>
                      <Label className="mb-2 block">קטגוריה</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="בחר קטגוריה" />
                        </SelectTrigger>
                        <SelectContent>
                          {supportCategories.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="mb-2 block">הודעה</Label>
                      <Textarea
                        placeholder="תאר את הבעיה או השאלה בפירוט..."
                        value={formData.message}
                        onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                        className="min-h-[120px]"
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={createTicketMutation.isPending}
                      className="w-full bg-[#1B5E20]"
                    >
                      {createTicketMutation.isPending ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-5 h-5 ml-2" />
                          שלח פנייה
                        </>
                      )}
                    </Button>


                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* FAQ Categories */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold">שאלות נפוצות</h2>
          
          {faqCategories.map((category, categoryIndex) => (
            <Card key={categoryIndex}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center`}>
                    <category.icon className={`w-6 h-6 ${category.color}`} />
                  </div>
                  <CardTitle className="text-lg">{category.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {category.questions.map((item, index) => {
                    const questionId = `${categoryIndex}-${index}`;
                    const isExpanded = expandedQuestion === questionId;

                    return (
                      <div key={index} className="border-b last:border-b-0 pb-2 last:pb-0">
                        <button
                          onClick={() => setExpandedQuestion(isExpanded ? null : questionId)}
                          className="w-full flex items-center justify-between py-3 text-right hover:bg-gray-50 rounded-lg px-2 transition-colors"
                        >
                          <span className="font-medium text-gray-900">{item.q}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
                          )}
                        </button>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <p className="text-gray-600 text-sm px-2 pb-3">{item.a}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">קישורים מהירים</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => navigate(createPageUrl('NotificationSettings'))}
            >
              הגדרות התראות
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => navigate(createPageUrl('Profile'))}
            >
              עריכת פרופיל
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => navigate(createPageUrl('Subscription'))}
            >
              שדרוג ל-PRO
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}