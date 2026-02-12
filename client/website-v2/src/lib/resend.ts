import { Resend, type UpdateContactOptions } from 'resend';
import { env } from '@/env';
import { baseUrl } from '@/lib/constants';
import NewsletterWelcomeEmail from '../../emails/newsletter-welcome';
import type { getPosts } from './source';

function getResend(): Resend {
  const key = env.RESEND_API_KEY;
  if (!key) throw new Error('Missing RESEND_API_KEY');
  return new Resend(key);
}

export async function updateContact({
  email,
  audienceId,
  ...props
}: {
  email: string;
  audienceId: string;
} & Omit<UpdateContactOptions, 'email' | 'audienceId' | 'id'>) {
  const { data, error } = await getResend().contacts.update({
    email,
    audienceId,
    ...props,
  });

  if (!data || error) {
    if (error?.name === 'not_found') {
      return null;
    }
    throw new Error(`Failed to update contact: ${error?.message}`);
  }

  return data;
}

export async function getContact({
  email,
  audienceId,
}: {
  email: string;
  audienceId: string;
}) {
  const { data: contacts, error } = await getResend().contacts.list({
    audienceId,
  });

  if (error || !contacts) {
    throw new Error(
      `Failed to list contacts: ${error?.message || 'Unknown error'}`
    );
  }

  const contact = contacts.data.find((contact) => contact.email === email);
  return contact || null;
}

export async function sendWelcomeEmail({
  posts,
  firstName,
  to,
}: {
  posts: ReturnType<typeof getPosts>;
  firstName: string;
  to: string;
}) {
  const from = env.EMAIL_FROM;
  if (!from) {
    throw new Error('Missing EMAIL_FROM environment variable');
  }
  if (!(firstName && to)) {
    throw new Error('Missing required email fields');
  }

  const formattedPosts = posts.map((post) => ({
    ...post.data,
    image: `${baseUrl}${post.data.image}`,
    url: `${baseUrl}${post.url}`,
  }));

  const { error } = await getResend().emails.send({
    from,
    to,
    subject: 'Welcome to my newsletter!',
    react: NewsletterWelcomeEmail({ firstName, posts: formattedPosts }),
  });

  if (error) {
    throw new Error(`Failed to send welcome email: ${JSON.stringify(error)}`);
  }
}
