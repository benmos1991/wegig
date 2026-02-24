import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function TermsPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 pb-20" dir="rtl">
      {/* Header */}
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowRight className="w-5 h-5" />
            חזור
          </button>
          <h1 className="text-2xl font-bold text-gray-900">תנאי שימוש ומדיניות – WeGig</h1>
          <p className="text-gray-500 mt-1">עדכון אחרון: פברואר 2026</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="space-y-6">
          {/* Section 1 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">1. מהות השירות</h2>
              <div className="space-y-3 text-gray-700">
                <p>1.1 WeGig הינה פלטפורמה דיגיטלית המאפשרת למשתמשים לפרסם עבודות נקודתיות ו/או להציע שירותים לביצוע עבודות.</p>
                <p>1.2 WeGig אינה צד לעסקה, אינה מתווך משפטי, ואינה ספק השירות בפועל.</p>
                <p>1.3 WeGig מספקת שירות טכנולוגי של פרסום, חשיפה וחיבור בין משתמשים בלבד.</p>
                <p>1.4 כל התקשרות בין משתמשים נעשית באופן ישיר ובאחריותם הבלעדית.</p>
              </div>
            </CardContent>
          </Card>

          {/* Section 2 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">2. מודל השירות והתשלום</h2>
              <div className="space-y-3 text-gray-700">
                <p>2.1 נכון למועד פרסום תנאים אלה, השימוש בפלטפורמה הינו חינמי ואינו כרוך בתשלום מצד המשתמשים.</p>
                <p>2.2 WeGig אינה גובה בשלב זה עמלה, דמי מנוי, תשלום עבור פרסום עבודה או כל תשלום אחר בגין שימוש בסיסי בפלטפורמה.</p>
                <p>2.3 WeGig שומרת לעצמה את הזכות, על פי שיקול דעתה הבלעדי, לעדכן את מודל הפעילות מעת לעת, לרבות:</p>
                <ul className="list-disc pr-6 space-y-1">
                  <li>גביית תשלום עבור שירותים מסוימים</li>
                  <li>השקת חבילות פרסום או מנוי</li>
                  <li>גביית עמלה בגין עסקאות</li>
                  <li>הצעת שירותים בתשלום לצד השירותים החינמיים</li>
                </ul>
                <p>2.4 במקרה של שינוי כאמור, תינתן הודעה מתאימה למשתמשים מראש, בהתאם להוראות הדין.</p>
                <p>2.5 המשך שימוש בפלטפורמה לאחר עדכון התנאים יהווה הסכמה לתנאים המעודכנים.</p>
              </div>
            </CardContent>
          </Card>

          {/* Section 3 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">3. תשלומים בין משתמשים</h2>
              <div className="space-y-3 text-gray-700">
                <p>3.1 כל התקשרות כספית בין המשתמשים נעשית באחריותם הבלעדית.</p>
                <p>3.2 WeGig אינה צד להעברות כספיות ואינה מספקת מנגנון נאמנות, סליקה או החזקת כספים.</p>
                <p>3.3 WeGig אינה אחראית לתשלומים, אי-תשלומים, ביטולים או מחלוקות כספיות בין משתמשים.</p>
                <p>3.4 מומלץ למשתמשים לפעול בזהירות ולבצע בדיקות מקדימות טרם התקשרות.</p>
              </div>
            </CardContent>
          </Card>

          {/* Section 4 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">4. אחריות והגבלת אחריות</h2>
              <div className="space-y-3 text-gray-700">
                <p>4.1 WeGig אינה אחראית לאיכות, לטיב, לזמינות או להתאמה של השירותים המוצעים בין המשתמשים.</p>
                <p>4.2 כל עסקה נעשית באחריות מלאה ובלעדית של הצדדים המעורבים בה.</p>
                <p>4.3 WeGig אינה מבטיחה:</p>
                <ul className="list-disc pr-6 space-y-1">
                  <li>קבלת עבודה</li>
                  <li>מציאת נותן שירות</li>
                  <li>רווח כספי</li>
                  <li>הצלחת פרסום</li>
                  <li>זמינות משתמשים באזור מסוים</li>
                </ul>
                <p>4.4 WeGig לא תישא באחריות לנזקים ישירים, עקיפים, תוצאתיים או כלכליים הנובעים משימוש בפלטפורמה.</p>
              </div>
            </CardContent>
          </Card>

          {/* Section 5 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">5. שימוש הוגן והתנהלות משתמשים</h2>
              <div className="space-y-3 text-gray-700">
                <p>5.1 חל איסור לפרסם מידע כוזב, מטעה, פוגעני, בלתי חוקי או מפר זכויות.</p>
                <p>5.2 חל איסור להשתמש בפלטפורמה למטרות בלתי חוקיות.</p>
                <p>5.3 WeGig רשאית להסיר פרסומים, להשעות או לחסום משתמשים לפי שיקול דעתה הבלעדי, לרבות במקרה של הפרת תנאים אלה.</p>
              </div>
            </CardContent>
          </Card>

          {/* Section 6 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">6. שינוי תנאים ושירותים</h2>
              <div className="space-y-3 text-gray-700">
                <p>6.1 WeGig רשאית לעדכן, לשנות, להוסיף או לגרוע מתנאי שימוש אלה מעת לעת, על פי שיקול דעתה הבלעדי.</p>
                <p>6.2 WeGig רשאית להוסיף שירותים בתשלום, לשנות מודל עסקי, לעדכן מבנה תמחור, או לשלב מנגנוני גבייה בעתיד.</p>
                <p>6.3 האחריות לעיין בתנאים המעודכנים מעת לעת חלה על המשתמש.</p>
              </div>
            </CardContent>
          </Card>

          {/* Section 7 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">7. הפסקת שירות</h2>
              <div className="space-y-3 text-gray-700">
                <p>WeGig רשאית לעדכן, לשנות, להפסיק או להגביל את השירותים, כולם או חלקם, בכל עת, בכפוף להוראות הדין.</p>
              </div>
            </CardContent>
          </Card>

          {/* Section 8 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">8. פרטיות ואבטחת מידע</h2>
              <div className="space-y-3 text-gray-700">
                <p>8.1 WeGig פועלת בהתאם לחוקי הגנת הפרטיות בישראל.</p>
                <p>8.2 המידע נאסף לצורך הפעלת השירות, שיפורו ויצירת קשר עם המשתמשים.</p>
                <p>8.3 ייתכן שימוש בנתונים אנונימיים לצרכים סטטיסטיים ותפעוליים.</p>
              </div>
            </CardContent>
          </Card>

          {/* Section 9 */}
          <Card>
            <CardContent className="p-6 text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4">9. דין וסמכות שיפוט</h2>
              <div className="space-y-3 text-gray-700">
                <p>9.1 על תנאי שימוש אלה יחולו דיני מדינת ישראל בלבד.</p>
                <p>9.2 סמכות השיפוט הבלעדית והייחודית בכל מחלוקת, תביעה או הליך משפטי הנוגעים לשימוש בפלטפורמה או לשירותים הניתנים במסגרתה, תהא נתונה לבתי המשפט המוסמכים בעיר חיפה בלבד.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}