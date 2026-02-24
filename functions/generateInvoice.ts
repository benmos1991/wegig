import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { jsPDF } from 'npm:jspdf@2.5.2';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Admin only' }, { status: 403 });
    }

    const { transaction_id } = await req.json();

    if (!transaction_id) {
      return Response.json({ error: 'Missing transaction_id' }, { status: 400 });
    }

    // Get transaction
    const transaction = await base44.asServiceRole.entities.Transaction.get(transaction_id);
    if (!transaction) {
      return Response.json({ error: 'Transaction not found' }, { status: 404 });
    }

    // Get user
    const transactionUser = await base44.asServiceRole.entities.User.get(transaction.user_id);

    // Create PDF
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('GigIt - Invoice', 105, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.text(`Invoice Date: ${new Date().toLocaleDateString('en-US')}`, 20, 35);
    doc.text(`Transaction ID: ${transaction.id.substring(0, 8)}`, 20, 42);
    
    // Customer info
    doc.setFontSize(12);
    doc.text('Bill To:', 20, 55);
    doc.setFontSize(10);
    doc.text(transactionUser.full_name, 20, 62);
    doc.text(transactionUser.email, 20, 69);
    
    // Company info
    doc.setFontSize(12);
    doc.text('From:', 120, 55);
    doc.setFontSize(10);
    doc.text('GigIt Ltd.', 120, 62);
    doc.text('Israel', 120, 69);
    
    // Line
    doc.line(20, 80, 190, 80);
    
    // Table header
    doc.setFontSize(11);
    doc.text('Description', 20, 90);
    doc.text('Amount', 150, 90, { align: 'right' });
    
    doc.line(20, 93, 190, 93);
    
    // Transaction details
    doc.setFontSize(10);
    let y = 103;
    
    if (transaction.type === 'commission') {
      doc.text('Service Commission (15%)', 20, y);
      doc.text(`₪${transaction.amount.toFixed(2)}`, 170, y, { align: 'right' });
    } else if (transaction.type === 'subscription') {
      doc.text('PRO Monthly Subscription', 20, y);
      doc.text(`₪${transaction.amount.toFixed(2)}`, 170, y, { align: 'right' });
    } else {
      doc.text(transaction.description || transaction.type, 20, y);
      doc.text(`₪${transaction.amount.toFixed(2)}`, 170, y, { align: 'right' });
    }
    
    // Total
    doc.line(20, y + 10, 190, y + 10);
    doc.setFontSize(12);
    doc.text('Total:', 120, y + 20);
    doc.text(`₪${transaction.amount.toFixed(2)}`, 170, y + 20, { align: 'right' });
    
    // Footer
    doc.setFontSize(8);
    doc.text('Thank you for using GigIt!', 105, 280, { align: 'center' });
    doc.text('For support: support@gigit.com', 105, 285, { align: 'center' });
    
    // Generate PDF buffer
    const pdfBuffer = doc.output('arraybuffer');
    
    return new Response(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${transaction.id.substring(0, 8)}.pdf"`
      }
    });

  } catch (error) {
    console.error('Invoice generation error:', error);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});