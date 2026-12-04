import nodemailer from 'npm:nodemailer@9.0.1';
import {createHandler} from './handler.mjs';
// Public requests are explicit form submissions. Owner requests use the existing
// HttpOnly Weinkeller session and a fixed owner allowlist; tokens are checked in-handler.
Deno.serve(createHandler({root:Deno.env.get('SUPABASE_URL')!,service:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,createTransport:options=>nodemailer.createTransport(options)}));
