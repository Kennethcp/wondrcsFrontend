import { LegalNotice, LoginBrand, LoginForm, type LoginCredentials } from '../components/organisms/auth'
import { AuthTemplate } from '../components/templates'

// Built from Dashboard - Copy.figcraft › "Login Page - Final".

export function LoginPage({ onLogin }: { onLogin: (credentials: LoginCredentials) => Promise<void> }) {
  return <AuthTemplate brand={<LoginBrand />} form={<LoginForm onLogin={onLogin} />} legal={<LegalNotice />} />
}
