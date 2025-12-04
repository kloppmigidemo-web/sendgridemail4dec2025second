
// This is a Vercel Serverless Function, which will be deployed at the `/api/send-email` endpoint.

export const config = {
  runtime: 'edge',
};

interface RequestBody {
    name: string;
    email: string;
}

export default async function handler(req: Request) {
  console.log('API route /api/send-email hit.');

  if (req.method !== 'POST') {
    console.log(`Method ${req.method} not allowed.`);
    return new Response(JSON.stringify({ message: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', 'Allow': 'POST' },
    });
  }

  try {
    const { name, email } = await req.json() as RequestBody;
    console.log(`Received request to send email to: ${email}`);

    if (!name || !email) {
      console.error('Missing name or email in request body.');
      return new Response(JSON.stringify({ message: 'Missing required fields: name and email' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
    const SENDGRID_SENDER_EMAIL = process.env.SENDGRID_SENDER_EMAIL;

    if (!SENDGRID_API_KEY || !SENDGRID_SENDER_EMAIL) {
      console.error('CRITICAL: SendGrid environment variables are not configured on the server.');
      return new Response(JSON.stringify({ message: 'Server configuration error. Please contact the administrator.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const emailBody = {
      personalizations: [
        {
          to: [{ email, name }],
          subject: 'this is a sendgrid test 2 4 dec 2025',
        },
      ],
      from: { email: SENDGRID_SENDER_EMAIL, name: 'Vercel Contact Form' },
      content: [
        {
          type: 'text/plain',
          value: "this is a test body message for test 2 4 dec 2025",
        },
      ],
    };

    console.log('Sending request to SendGrid API...');
    const sendgridResponse = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SENDGRID_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailBody),
    });

    console.log(`Received response from SendGrid with status: ${sendgridResponse.status}`);

    if (sendgridResponse.ok) { // SendGrid returns 202 Accepted on success.
       console.log('Successfully sent email via SendGrid.');
       return new Response(JSON.stringify({ message: 'Email sent successfully! Please check your inbox.' }), {
        status: 202,
        headers: { 'Content-Type': 'application/json' },
      });
    } else {
      const errorData = await sendgridResponse.json().catch(() => ({})); 
      const errorMessage = errorData?.errors?.[0]?.message || 'Failed to send email due to an unknown SendGrid error.';
      console.error(`SendGrid API error (${sendgridResponse.status}):`, JSON.stringify(errorData, null, 2));
      return new Response(JSON.stringify({ message: errorMessage }), {
        status: sendgridResponse.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

  } catch (error) {
    console.error('Unhandled error in send-email handler:', error);
    const message = error instanceof Error ? 'There was a problem with your request.' : 'An unexpected server error occurred.';
    return new Response(JSON.stringify({ message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
   