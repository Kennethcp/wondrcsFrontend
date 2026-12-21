import { WorkspaceHeader } from '../components/organisms/shell'
import { ConsoleTemplate } from '../components/templates'
import { useAuthStore } from '../stores/authStore'
import { initialsOf } from '../utilities/people'
import { StaffManagementPage } from './admin/StaffManagementPage'

export function AdminPage() {
  const staff = useAuthStore((state) => state.staff)
  const signOut = useAuthStore((state) => state.signOut)
  if (!staff) return null
  const name = staff.fullName
  return (
    <ConsoleTemplate
      header={
        <WorkspaceHeader
          product="Admin Portal"
          items={['Manajemen Staf']}
          active="Manajemen Staf"
          onNavigate={() => undefined}
          user={{ name, subtitle: 'Admin', initials: initialsOf(name), tone: 'orange' }}
          onSignOut={signOut}
        />
      }
    >
      <StaffManagementPage currentStaffId={staff.id} />
    </ConsoleTemplate>
  )
}
