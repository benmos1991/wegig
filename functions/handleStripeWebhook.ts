import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import Stripe from 'npm:stripe@17.5.0';

const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY'));

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const signature = req.headers.get('stripe-signature');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');

  try {
    const body = await req.text();
    
    // Verify webhook signature
    const event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret
    );

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { job_id, provider_id, commission, net_amount } = session.metadata;

      // Update transaction to completed
      const transactions = await base44.asServiceRole.entities.Transaction.filter({
        job_id: job_id,
        user_id: provider_id,
        status: 'pending'
      });

      if (transactions.length > 0) {
        await base44.asServiceRole.entities.Transaction.update(transactions[0].id, {
          status: 'completed'
        });
      }

      // Update job status
      await base44.asServiceRole.entities.Job.update(job_id, {
        status: 'completed',
        completed_at: new Date().toISOString()
      });

      // Update provider profile
      const profiles = await base44.asServiceRole.entities.UserProfile.filter({ user_id: provider_id });
      if (profiles.length > 0) {
        const profile = profiles[0];
        await base44.asServiceRole.entities.UserProfile.update(profile.id, {
          wallet_balance: (profile.wallet_balance || 0) + parseFloat(net_amount),
          total_earned: (profile.total_earned || 0) + parseFloat(net_amount),
          jobs_completed: (profile.jobs_completed || 0) + 1
        });
      }

      // Send notification
      await base44.asServiceRole.functions.invoke('sendNotification', {
        user_id: provider_id,
        type: 'payment',
        title: 'התשלום התקבל!',
        body: `קיבלת תשלום של ₪${net_amount} עבור עבודה שהשלמת`,
        data: { job_id }
      });
    }

    return Response.json({ received: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
});