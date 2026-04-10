import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export default function DebugArticlesPage() {
  const [articles, setArticles] = useState<any[]>([])
  const [publishedArticles, setPublishedArticles] = useState<any[]>([])
  const [profiles, setProfiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true)
        setError(null)

        // 1. Получаем все статьи
        console.log('Fetching all articles...')
        const { data: allArticles, error: articlesError } = await supabase
          .from('articles')
          .select('id, title, author_id, published_at, created_at, deleted_at')
          .limit(10)

        if (articlesError) {
          console.error('Articles error:', articlesError)
          setError(`Articles error: ${articlesError.message}`)
        } else {
          console.log('All articles:', allArticles)
          setArticles(allArticles || [])
        }

        // 2. Получаем опубликованные статьи
        console.log('Fetching published articles...')
        const { data: published, error: publishedError } = await supabase
          .from('articles')
          .select('id, title, author_id, published_at, created_at')
          .not('published_at', 'is', null)
          .not('deleted_at', 'is', null)
          .limit(10)

        if (publishedError) {
          console.error('Published articles error:', publishedError)
        } else {
          console.log('Published articles:', published)
          setPublishedArticles(published || [])
        }

        // 3. Получаем профили
        console.log('Fetching profiles...')
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, username, role, created_at')
          .limit(10)

        if (profilesError) {
          console.error('Profiles error:', profilesError)
        } else {
          console.log('Profiles:', profilesData)
          setProfiles(profilesData || [])
        }

        // 4. Тестируем функцию подключения
        console.log('Testing connection function...')
        const { data: connectionTest, error: connectionError } = await supabase
          .rpc('test_connection')
          
        console.log('Connection test result:', { data: connectionTest, error: connectionError })

        // 5. Тестируем getProfileArticles для первого профиля
        if (profilesData && profilesData.length > 0) {
          const testProfileId = profilesData[0].id
          console.log(`Testing getProfileArticles for profile ${testProfileId}...`)
          
          // 4a. Тестируем прямой запрос через Supabase клиент
          console.log('Testing direct Supabase client query...')
          const { data: directArticles, error: directError } = await supabase
            .from('articles')
            .select(`
              id,
              title,
              author_id,
              published_at,
              author:profiles!articles_author_id_fkey (
                id,
                username
              )
            `)
            .eq('author_id', testProfileId)
            .not('published_at', 'is', null)
            .limit(3)
            
          console.log('Direct Supabase query result:', { data: directArticles, error: directError })
          
          // 4b. Тестируем через API (если есть)
          try {
            const response = await fetch(`/api/debug/profile-articles?userId=${testProfileId}`)
            if (response.ok) {
              const result = await response.json()
              console.log('getProfileArticles API result:', result)
            } else {
              console.log('API endpoint not available or error:', response.status)
            }
          } catch (apiError) {
            console.log('API endpoint not available:', apiError)
          }
        }

      } catch (err) {
        console.error('Fetch error:', err)
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Debug Articles</h1>
        <p>Loading...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Debug Articles</h1>
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <strong>Error:</strong> {error}
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Debug Articles Page</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* All Articles */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">All Articles ({articles.length})</h2>
          <div className="space-y-2">
            {articles.map(article => (
              <div key={article.id} className="border-b pb-2">
                <div className="font-medium">{article.title}</div>
                <div className="text-sm text-gray-600">
                  ID: {article.id} | Author: {article.author_id} | 
                  Published: {article.published_at ? 'Yes' : 'No'} |
                  Deleted: {article.deleted_at ? 'Yes' : 'No'}
                </div>
                <div className="text-xs text-gray-500">
                  Created: {new Date(article.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Published Articles */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Published Articles ({publishedArticles.length})</h2>
          <div className="space-y-2">
            {publishedArticles.map(article => (
              <div key={article.id} className="border-b pb-2">
                <div className="font-medium">{article.title}</div>
                <div className="text-sm text-gray-600">
                  ID: {article.id} | Author: {article.author_id}
                </div>
                <div className="text-xs text-gray-500">
                  Published: {new Date(article.published_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Profiles */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Profiles ({profiles.length})</h2>
          <div className="space-y-2">
            {profiles.map(profile => (
              <div key={profile.id} className="border-b pb-2">
                <div className="font-medium">{profile.username}</div>
                <div className="text-sm text-gray-600">
                  ID: {profile.id} | Role: {profile.role}
                </div>
                <div className="text-xs text-gray-500">
                  Created: {new Date(profile.created_at).toLocaleString()}
                </div>
                <a 
                  href={`/it/profile/${profile.id}`}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  View Profile →
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* Debug Info */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Debug Info</h2>
          <div className="text-sm space-y-2">
            <div><strong>Total Articles:</strong> {articles.length}</div>
            <div><strong>Published Articles:</strong> {publishedArticles.length}</div>
            <div><strong>Profiles:</strong> {profiles.length}</div>
            <div><strong>Supabase URL:</strong> {import.meta.env.VITE_SUPABASE_URL}</div>
            <div><strong>Expected URL:</strong> https://lublvnvoawndnmkgndct.supabase.co</div>
            <div><strong>URL Match:</strong> {import.meta.env.VITE_SUPABASE_URL === 'https://lublvnvoawndnmkgndct.supabase.co' ? '✅ YES' : '❌ NO'}</div>
            <div><strong>Has Anon Key:</strong> {import.meta.env.VITE_SUPABASE_ANON_KEY ? '✅ YES' : '❌ NO'}</div>
            <div><strong>Environment:</strong> {import.meta.env.MODE}</div>
          </div>
          <div className="mt-4 p-4 bg-gray-100 rounded">
            <p className="text-sm">
              Open browser console (F12) to see detailed logs.
            </p>
            <p className="text-sm mt-2">
              Click on "View Profile →" to test profile pages.
            </p>
            <p className="text-sm mt-2 font-semibold">
              Check if Supabase URL matches expected URL!
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
