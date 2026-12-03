
import SignupForm from '../components/signup-form';
import LoginForm from '../components/login-form';

export default async function ItemsPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-12">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-8 md:grid-cols-2">

        <LoginForm />

        <SignupForm />

      </div>
    </main>
  );
}
