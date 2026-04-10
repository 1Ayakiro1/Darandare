// Test script to verify forum API functionality
// Run with: node test-forum-api.js

import { createClient } from '@supabase/supabase-js';

// Load environment variables
const supabaseUrl = 'https://lublvnvoawndnmkgndct.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx1Ymx2bnZvYXduZG5ta2duZGN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQxNTEzMDUsImV4cCI6MjA3OTcyNzMwNX0.Hcm7vuV3NCmI1cptohrHBs9lBSwoSESQ9d_G2PVBqHM';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testForumAPI() {
  console.log('🧪 Testing Forum API...\n');

  const realmId = 'ff589a63-08cc-4bfc-a58f-035d9da3958f'; // IT realm

  try {
    // Test 1: Get discussion categories
    console.log('1️⃣ Testing discussion categories...');
    const { data: categories, error: categoriesError } = await supabase
      .from('discussion_categories')
      .select('*')
      .eq('realm_id', realmId)
      .order('sort_order', { ascending: true })
      .limit(5);

    if (categoriesError) {
      console.error('❌ Categories error:', categoriesError);
    } else {
      console.log(`✅ Found ${categories.length} categories`);
      console.log('   Sample:', categories[0]?.name);
    }

    // Test 2: Search discussions (main function)
    console.log('\n2️⃣ Testing search_discussions RPC...');
    const { data: discussions, error: discussionsError } = await supabase
      .rpc('search_discussions', {
        p_skip: 0,
        p_take: 5,
        p_realm_id: realmId,
        p_sort: 'newest'
      });

    if (discussionsError) {
      console.error('❌ Discussions error:', discussionsError);
    } else {
      console.log(`✅ Found ${discussions.length} discussions`);
      if (discussions.length > 0) {
        const discussion = discussions[0];
        console.log('   Sample discussion:', {
          id: discussion.id,
          title: discussion.title,
          author: discussion.author?.username,
          replies: discussion.replies_count,
          status: discussion.status
        });
      }
    }

    // Test 3: Get specific discussion
    if (discussions && discussions.length > 0) {
      console.log('\n3️⃣ Testing get_discussion RPC...');
      const { data: discussion, error: discussionError } = await supabase
        .rpc('get_discussion', {
          p_discussion_id: discussions[0].id,
          p_user_id: null
        });

      if (discussionError) {
        console.error('❌ Get discussion error:', discussionError);
      } else {
        console.log('✅ Retrieved specific discussion');
        console.log('   Title:', discussion.title);
        console.log('   Content length:', discussion.content?.length || 0);
      }
    }

    // Test 4: Test get_display_profile function
    console.log('\n4️⃣ Testing get_display_profile RPC...');
    const { data: profile, error: profileError } = await supabase
      .rpc('get_display_profile', {
        p_user_id: '5455e245-d040-4c07-9c3b-4c3334769cf5',
        p_realm_id: realmId
      });

    if (profileError) {
      console.error('❌ Profile error:', profileError);
    } else {
      console.log('✅ Retrieved user profile');
      console.log('   User:', profile[0]?.display_name);
      console.log('   Avatar URL:', profile[0]?.avatar_url ? '✓' : '✗');
    }

    console.log('\n🎉 Forum API test completed!');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

testForumAPI();
