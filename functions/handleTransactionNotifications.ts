import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { event, data, old_data } = await req.json();

    if (!event || !data) {
      return Response.json({ error: 'Missing event data' }, { status: 400 });
    }

    const transaction = data;

    // Transaction completed successfully
    if (event.type === 'update' && old_data?.status === 'pending' && transaction.status === 'completed') {
      let title = '';
      let body = '';

      if (transaction.type === 'job_payment') {
        title = '💰 התשלום עבר בהצלחה!';
        body = `קיבלת תשלום של ₪${transaction.net_amount} עבור עבודה`;
      } else if (transaction.type === 'withdrawal') {
        title = '✅ המשיכה בוצעה!';
        body = `המשיכה של ₪${transaction.amount} עברה בהצלחה`;
      } else if (transaction.type === 'subscription') {
        title = '🎉 המינוי שלך פעיל!';
        body = 'המינוי PRO שלך פעיל ומוכן לשימוש';
      } else {
        return Response.json({ success: true, notification_sent: 0 });
      }

      await base44.asServiceRole.entities.Notification.create({
        user_id: transaction.user_id,
        type: 'payment',
        title,
        body,
        data: { transaction_id: transaction.id, job_id: transaction.job_id }
      });

      return Response.json({ success: true, notification_sent: 1 });
    }

    return Response.json({ success: true, notification_sent: 0 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});