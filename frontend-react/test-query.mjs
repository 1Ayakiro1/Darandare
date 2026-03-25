import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load env vars
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJh...'; // Should load from .env

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  console.log('Testing query to blog_users...');
  const { data, error } = await supabase
    .from('blog_users')
    .select(`
      role,
      user:profiles (id, username, avatar_url)
    `)
    .limit(1);

  if (error) {
    console.error('ERROR from Supabase:', error.message, error.details, error.hint);
  } else {
    console.log('SUCCESS! Data:', data);
  }
}

test();
