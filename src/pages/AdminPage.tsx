import { adminRoute } from '../utilities/routing/workspaceRoutes'
import { WorkspaceHeader } from '../components/organisms/shell'
import { ConsoleTemplate } from '../components/templates'
import { initialsOf } from '../utilities/people'
import { StaffManagementPage } from './admin/StaffManagementPage'

export function AdminPage({ name, staffId, onSignOut }: { name: string; staffId: number; onSignOut: () => void }) {
  return (
    <ConsoleTemplate
      header={
        <WorkspaceHeader
          product="Admin Portal"
          items={['Manajemen Staf']}
          routes={{ 'Manajemen Staf': adminRoute }}
          user={{ name, subtitle: 'Admin', initials: initialsOf(name), tone: 'orange' }}
          onSignOut={onSignOut}
        />
      }
    >
      <StaffManagementPage currentStaffId={staffId} />
    </ConsoleTemplate>
  )
}
