// for making it page.tsx of / api a server component
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { auth } from './auth';

export const getRequestSession = cache(async () =>
   auth.api.getSession({ headers: await headers() })
);

export const requireAuth = async () => {
   const session = await getRequestSession();

   if (!session) {
      redirect("/login");
   }

   return session;
}


export const requireUnAuth = async () => {
   const session = await getRequestSession();

   if (session) {
      redirect("/");
   }

   return session;
}

