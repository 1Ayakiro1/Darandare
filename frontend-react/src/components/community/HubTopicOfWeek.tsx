import { Link } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { Star, Fire } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

export function HubTopicOfWeek() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  
  // Hardcoded for presentation
  const topic = {
    title: 'Будущее AI',
    description: 'Обсуждаем влияние искусственного интеллекта на повседневную жизнь, работу и творчество. Собрали лучшие материалы за неделю.',
    image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=800&h=400',
    articlesCount: 12,
    discussionsCount: 34
  }

  return (
    <section 
      className={cn(
        "flex flex-col h-full rounded-[var(--radius-lg)] border-0 overflow-hidden",
        "relative group"
      )}
      aria-label="Topic of the Week"
    >
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src={topic.image} 
          alt={topic.title} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      </div>

      <div className="relative z-10 flex flex-col h-full justify-between p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/90 px-3 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-md">
            <Star weight="fill" size={14} />
            {t('communityHub.widgets.topicOfWeek')}
          </span>
        </div>

        <div className="mt-auto pt-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 leading-tight">
            {topic.title}
          </h2>
          <p className="text-sm text-white/80 line-clamp-2 mb-4 max-w-[90%]">
            {topic.description}
          </p>
          
          <div className="flex items-center gap-4">
            <Link
              to={`${communityBase}/articles?tag=${topic.title}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-white hover:text-primary transition-colors"
            >
              <Fire className="text-primary" weight="fill" />
              {topic.articlesCount} статей
            </Link>
            <Link
              to={`${communityBase}/discussions?tag=${topic.title}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-white hover:text-primary transition-colors"
            >
              <Star className="text-primary" weight="fill" />
              {topic.discussionsCount} обсуждений
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
