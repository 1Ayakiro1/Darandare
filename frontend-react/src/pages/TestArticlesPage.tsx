import { useEffect } from 'react'
import { getArticles } from '@/api/articles'

export default function TestArticlesPage() {
  useEffect(() => {
    console.log('TestArticlesPage: Component mounted')
    
    const testAPI = async () => {
      try {
        console.log('TestArticlesPage: Calling getArticles...')
        const result = await getArticles({
          page: 1,
          pageSize: 3
        })
        console.log('TestArticlesPage: Success!', result)
        
        if (result.data && result.data.length > 0) {
          console.log('TestArticlesPage: First article:', {
            id: result.data[0].id,
            title: result.data[0].title,
            previewImage: result.data[0].previewImage,
            author: result.data[0].author,
            reaction_counts: result.data[0].reaction_counts
          })
        }
      } catch (error) {
        console.error('TestArticlesPage: Error:', error)
      }
    }
    
    testAPI()
  }, [])

  return (
    <div style={{ padding: '20px' }}>
      <h1>Test Articles API</h1>
      <p>Check console for results...</p>
    </div>
  )
}
