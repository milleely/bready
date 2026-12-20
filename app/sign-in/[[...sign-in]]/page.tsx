import { SignIn } from '@clerk/nextjs'

export default function Page() {
  return (
    <div className="min-h-screen flex items-center justify-center surface-page-warm">
      <div className="w-full max-w-md flex flex-col items-center">
        <div className="text-center mb-8">
          <h1 className="mb-2 text-3xl font-semibold tracking-tight text-foreground">
            Welcome to Bready
          </h1>
          <p className="text-sm text-muted-foreground">Household spending, budgets, and monthly close.</p>
        </div>
        <SignIn />
      </div>
    </div>
  )
}
