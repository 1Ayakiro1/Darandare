import { supabase } from '@/lib/supabase'
import { ArticleDifficulty, ArticleStatus } from '@/stores/editorStore'

export interface CreateArticleDTO {
  title: string
  content: any
  excerpt: string
  tags: string[]
  difficulty: ArticleDifficulty
  preview_url?: string
  status: ArticleStatus
}

export const createArticle = async (article: CreateArticleDTO) => {
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('User not authenticated')

  const { data, error } = await supabase
    .from('v2_articles')
    .insert({
      ...article,
      author_id: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export const getUserArticles = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('User not authenticated')

  const { data, error } = await supabase
    .from('v2_articles')
    .select('*')
    .eq('author_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}
