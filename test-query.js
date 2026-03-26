import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: 'frontend-react/.env.local' });

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function test() {
  const { data, error } = await supabase
    .from('blog_bans')
    .select(`
      blog_id, user_id, banned_by, reason, expires_at, created_at,
      user:profiles!blog_bans_user_id_fkey (id, username, nickname, avatar_url)
    `)
    .limit(1);
    
  console.log('blog_bans_user_id_fkey', { data, error });
  
  const { data: d2, error: e2 } = await supabase
    .from('blog_bans')
    .select(`
      blog_id, user_id, banned_by, reason, expires_at, created_at,
      user:profiles!channel_bans_user_id_fkey (id, username, nickname, avatar_url)
    `)
    .limit(1);
    
  console.log('channel_bans_user_id_fkey', { d2, e2 });

  const { data: d3, error: e3 } = await supabase
    .from('blog_bans')
    .select(`
      blog_id, user_id, banned_by, reason, expires_at, created_at,
      user:profiles!user_id (id, username, nickname, avatar_url)
    `)
    .limit(1);
    
  console.log('user_id', { d3, e3 });
}
test();
