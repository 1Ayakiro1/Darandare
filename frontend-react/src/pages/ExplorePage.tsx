/**
 * Explore / Discover page: trending, top authors, popular tags.
 * Reuses the same sidebar blocks previously shown in DiscoverSheet; linked from second panel.
 */
import { useNavigate } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { ScrollArea } from '@/components/ui/scroll-area'
import { getTrendingPopularTags } from '@/api/articles'
import { SidebarTrending } from '@/components/community/sidebar/SidebarTrending'
import { SidebarTopAuthors } from '@/components/community/sidebar/SidebarTopAuthors'
import { SidebarPopularTags } from '@/components/community/sidebar/SidebarPopularTags'

export default function ExplorePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  useDocumentTitle(t('community.discover'))

  const { data: popularTagsData = [] } = useQuery({
    queryKey: ['trending-tags', 'week'],
    queryFn: () => getTrendingPopularTags('week', 20),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  const popularTags = popularTagsData.map((x) => x.tag)

  const handleTagClick = (tag: string) => {
    navigate(`${communityBase}/articles`, { state: { tagFilter: tag } })
  }

  return (
    <ScrollArea className="h-full">
      <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
        <h2 className="text-xl font-semibold text-foreground">{t('community.discover')}</h2>
        <div className="space-y-6">
          <SidebarTrending />
          <SidebarTopAuthors />
          <SidebarPopularTags
            tags={popularTags.length > 0 ? popularTags : undefined}
            selectedTags={[]}
            onTagClick={handleTagClick}
          />
        </div>
      </div>
    </ScrollArea>
  )
}
