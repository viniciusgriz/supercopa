import { useEdition } from '../lib/store'
import { criteriaLabel } from '../lib/compute'
import { Card, Empty, PageTitle } from '../components/ui'
import { RichText } from './parts'

export default function Regulation() {
  const { edition } = useEdition()
  if (!edition) return <Empty>Sem edição cadastrada.</Empty>
  return (
    <div>
      <PageTitle sub={edition.subtitle}>Regulamento</PageTitle>
      <Card className="p-5">
        {edition.regulation ? <RichText text={edition.regulation} /> : <Empty>Regulamento ainda não publicado.</Empty>}
        <div className="prose-sc text-prata/90">
          <h2>Critérios de desempate</h2>
          <ul>{(edition.tiebreakers || []).map((c) => <li key={c}>{criteriaLabel(c)}</li>)}</ul>
        </div>
      </Card>
    </div>
  )
}
