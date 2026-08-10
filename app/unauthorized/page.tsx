import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getCurrentPlayer, hasTeamAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

type UnauthorizedPageProps = {
  searchParams: Promise<{ name?: string; error?: string }>;
};

export default async function UnauthorizedPage({
  searchParams,
}: UnauthorizedPageProps) {
  if ((await hasTeamAuth()) && (await getCurrentPlayer())) {
    redirect("/me");
  }

  const params = await searchParams;
  const initialName = params.name?.trim() ?? "";
  const initialError =
    params.error === "roster" ? "Name not on roster." : null;

  return (
    <main className="unauth">
      <div className="unauth-card page-enter">
        <p className="brand-mark">
          1 Inch <span>Vert</span>
        </p>
        <p className="unauth-card__tag">Team hub</p>
        <LoginForm initialName={initialName} initialError={initialError} />
      </div>
    </main>
  );
}
