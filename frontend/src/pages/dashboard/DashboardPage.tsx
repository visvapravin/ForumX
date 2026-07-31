import { useQuery } from '@tanstack/react-query'
import { dashboardService } from '../../services/dashboardService'
import { EmptyState } from '../../components/dashboard/EmptyState'
import { LoadingSkeleton } from '../../components/dashboard/LoadingSkeleton'
import { QuestionCard } from '../../components/dashboard/QuestionCard'
import { QuestionFilters } from '../../components/dashboard/QuestionFilters'

export const DashboardPage = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['questions', 'feed'],
    queryFn: dashboardService.getHomeFeed,
  })

  return (
    <div className="mx-auto max-w-[950px] px-5 lg:px-6">
      <div>
        <QuestionFilters />
      </div>

      <div className="mt-5">
        {isLoading ? <LoadingSkeleton /> : null}
        {!isLoading && data?.questions.length === 0 ? <EmptyState /> : null}
        {!isLoading && data?.questions.length ? (
          <div className="space-y-[14px]">
            {data.questions.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
