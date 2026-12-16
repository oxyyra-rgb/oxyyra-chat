import SignUpFlow from "./signup-flow";
import AuthScene from "../auth-scene";

type SignUpPageProps = {
  searchParams: Promise<{ error?: string; next?: string }>;
};

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const { error, next } = await searchParams;

  return (
    <AuthScene signup>
          <SignUpFlow error={error} next={next} />
    </AuthScene>
  );
}
