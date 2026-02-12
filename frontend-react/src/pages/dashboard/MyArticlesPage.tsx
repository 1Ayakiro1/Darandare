import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  MoreVertical,
  Plus
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { getUserArticles } from '@/api/v2_articles'
import { normalizeR2Url } from '@/lib/r2-url-helper'

export default function MyArticlesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('all')

  const { data: articles, isLoading } = useQuery({
    queryKey: ['my-articles'],
    queryFn: getUserArticles
  })

  const filteredArticles = articles?.filter(article => {
    if (activeTab === 'all') return true
    return article.status === activeTab
  }) || []

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  }

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  }

  return (
    <div className="container max-w-5xl py-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{t('nav.my_articles')}</h1>
        <Button onClick={() => navigate('/editor/new')}>
          <Plus className="h-4 w-4 mr-2" />
          {t('nav.create_article')}
        </Button>
      </div>

      <Tabs defaultValue="all" onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 lg:w-[400px]">
          <TabsTrigger value="all">{t('dashboard.all')}</TabsTrigger>
          <TabsTrigger value="draft">{t('dashboard.drafts')}</TabsTrigger>
          <TabsTrigger value="pending">{t('dashboard.pending')}</TabsTrigger>
          <TabsTrigger value="published">{t('dashboard.published')}</TabsTrigger>
        </TabsList>
        
        <TabsContent value={activeTab} className="mt-6">
          <AnimatePresence mode="wait">
            <motion.div
              variants={container}
              initial="hidden"
              animate="show"
              className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {filteredArticles.length === 0 ? (
                <motion.div variants={item} className="col-span-full text-center py-12 text-muted-foreground">
                  {t('dashboard.empty')}
                </motion.div>
              ) : (
                filteredArticles.map((article) => (
                  <motion.div key={article.id} variants={item}>
                    <Card className="h-full flex flex-col hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate(`/community/articles/${article.id}`)}>
                      {article.preview_url && (
                        <div className="aspect-video w-full overflow-hidden rounded-t-lg bg-muted">
                           <img 
                              src={normalizeR2Url(article.preview_url)} 
                              alt={article.title}
                              className="w-full h-full object-cover transition-transform hover:scale-105"
                           />
                        </div>
                      )}
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <Badge variant={
                            article.status === 'published' ? 'default' : 
                            article.status === 'pending' ? 'secondary' : 'outline'
                          }>
                            {t(`dashboard.${article.status === 'draft' ? 'drafts' : article.status}`)}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(article.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <CardTitle className="line-clamp-2 mt-2">{article.title || 'Untitled'}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground line-clamp-3">
                          {article.excerpt || t('editor.excerpt_placeholder')}
                        </p>
                      </CardContent>
                      <CardFooter className="mt-auto">
                        <div className="flex gap-2 text-xs text-muted-foreground">
                           {article.difficulty && (
                             <Badge variant="secondary" className="text-[10px] px-1.5 h-5">
                               {t(`editor.levels.${article.difficulty}`)}
                             </Badge>
                           )}
                           {article.tags?.slice(0, 2).map((tag: string) => (
                             <Badge key={tag} variant="outline" className="text-[10px] px-1.5 h-5">
                               {tag}
                             </Badge>
                           ))}
                           {article.tags?.length > 2 && (
                             <span className="text-[10px] flex items-center">+{article.tags.length - 2}</span>
                           )}
                        </div>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))
              )}
            </motion.div>
          </AnimatePresence>
        </TabsContent>
      </Tabs>
    </div>
  )
}
