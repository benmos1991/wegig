import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import Stripe from 'npm:stripe@17.5.0';

const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { job_id } = await req.json();
    
    const jobs = await base44.entities.Job.filter({ id: job_id });
    const job = jobs[0];
    
    if (!job) {
      return Response.json({ error: 'Job not found' }, { status: 404 });
    }

    if (job.requester_id !== user.id) {
      return Response.json({ error: 'Not authorized' }, { status: 403 });
    }

    // Get provider profile to check if PRO
    const providerProfiles = await base44.entities.UserProfile.filter({ user_id: job.provider_id });
    const providerProfile = providerProfiles[0];
    
    // Calculate commission: 15% for free users, 0% for PRO users
    const commissionRate = providerProfile?.is_pro ? 0 : 0.15;
    const commission = job.price * commissionRate;
    const netAmount = job.price - commission;

    // Create pending transaction
    await base44.entities.Transaction.create({
      user_id: job.provider_id,
      job_id: job.id,
      type: 'job_payment',
      amount: job.price,
      commission: commission,
      net_amount: netAmount,
      status: 'pending',
      description: `תשלום עבור: ${job.title}`
    });

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'ils',
          product_data: {
            name: job.title,
            description: `תשלום עבור עבודה: ${job.title}`,
          },
          unit_amount: Math.round(job.price * 100),
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${req.headers.get('origin')}/JobDetails?id=${job.id}&payment=success`,
      cancel_url: `${req.headers.get('origin')}/JobDetails?id=${job.id}&payment=cancelled`,
      metadata: {
        job_id: job.id,
        provider_id: job.provider_id,
        commission: commission.toString(),
        net_amount: netAmount.toString()
      }
    });

    return Response.json({ checkout_url: session.url });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});